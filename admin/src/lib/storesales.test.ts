import { describe, expect, it } from 'vitest';
import type { CashAccount, StoreItem, StoreSaleLine } from '@sa-ecommerce/api';
import {
	accountsFor,
	creditReady,
	newSaleLine,
	normalPrice,
	refundOf,
	roughAmount,
	saleLineFrom,
	shortVariants,
	stocked,
	toPricing,
	toSaleInput,
	type SaleForm
} from './storesales';

const item = {
	variant_id: 'v',
	sku: 'A',
	product_name: 'Bola',
	variant_label: '5',
	price: '75000.00',
	available: '13',
	units: [
		{ id: 'pcs', code: 'PCS', factor: '1' },
		{ id: 'dus', code: 'DUS', factor: '12' }
	]
} as StoreItem;
const form = (over: Partial<SaleForm> = {}): SaleForm => ({
	warehouseId: 'w',
	date: '2027-01-02',
	customerId: '',
	buyerName: ' ',
	buyerPhone: '',
	method: 'cash',
	accountId: 'k',
	dueDate: '',
	down: '',
	discountKind: 'amount',
	discount: '',
	notes: '',
	lines: [newSaleLine(item)],
	...over
});

describe('a sale being written', () => {
	it('starts a line with one piece at the product price', () => {
		const l = newSaleLine(item);
		expect([l.label, l.qty, l.price]).toEqual(['Bola · 5', '1', '75000']);
		l.unitId = 'dus';
		expect(normalPrice(l)).toBe('900000');
	});

	it('reads rupiah with dots and a percentage with a comma', () => {
		const l = { ...newSaleLine(item), price: '70.000', qty: '2', discount: '2,5' };
		l.discountKind = 'percent';
		expect(roughAmount(l)).toBe(136500);
		const body = toSaleInput(form({ lines: [l] }), '200.000');
		expect(body.lines[0]).toMatchObject({ unit_price: '70000', discount_value: '2.5' });
		expect(body).toMatchObject({ received_amount: '200000', buyer_name: '' });
		expect(toSaleInput(form({ method: 'qris' }), '200.000').received_amount).toBeUndefined();
	});

	it('sends what is not a number as typed, for the server to refuse', () => {
		expect(toSaleInput(form({ discount: 'sepuluh' })).discount_value).toBe('sepuluh');
	});

	it('adds up the lines of one variant against its stock', () => {
		const [a, b] = [newSaleLine(item), { ...newSaleLine(item), unitId: 'dus' }];
		expect(shortVariants([a, b]).size).toBe(0);
		expect(shortVariants([{ ...a, qty: '2' }, b]).has('v')).toBe(true);
		expect(shortVariants([{ ...a, qty: '99', available: null }]).size).toBe(0);
	});
});

describe('a sale on credit', () => {
	const credit = (over: Partial<SaleForm> = {}) =>
		form({ method: 'credit', customerId: 'b', dueDate: '2027-02-01', ...over });

	it('needs a buyer, a date not before the sale and less than the total down', () => {
		expect(creditReady(credit(), 75000)).toBe(true);
		expect(creditReady(credit({ down: '25.000' }), 75000)).toBe(true);
		expect(creditReady(credit({ down: '75.000' }), 75000)).toBe(false);
		expect(creditReady(credit({ down: 'x' }), 75000)).toBe(false);
		expect(creditReady(credit({ customerId: '' }), 75000)).toBe(false);
		expect(creditReady(credit({ dueDate: '2027-01-01' }), 75000)).toBe(false);
	});

	it('names an account only for a down payment', () => {
		expect(toSaleInput(credit())).toMatchObject({ customer_id: 'b', due_date: '2027-02-01' });
		expect(toSaleInput(credit()).cash_account_id).toBeUndefined();
		expect(toSaleInput(credit({ down: '25.000' }))).toMatchObject({
			down_amount: '25000',
			cash_account_id: 'k'
		});
	});

	it('is priced before its terms are filled in', () => {
		const till = { id: 'k', type: 'cash' } as CashAccount;
		const body = toPricing(credit({ dueDate: '' }), [till]);
		expect(body.payment_method).toBe('cash');
		expect(body.due_date).toBeUndefined();
	});
});

it('reads a saved line of an item no longer for sale', () => {
	const l = saleLineFrom({
		variant_id: 'v',
		unit_id: 'pcs',
		factor: '1',
		qty: '2.000',
		unit_price: '75000.00',
		discount_kind: 'amount',
		discount_value: '0.00',
		item: { product_name: 'Bola', variant_label: '', sku: 'A', unit_code: 'PCS' }
	} as StoreSaleLine);
	expect([l.qty, l.price, l.discount, l.available]).toEqual(['2', '75000', '', null]);
	stocked(l, item);
	expect([l.price, l.basePrice, l.available, l.units.length]).toEqual(['75000', '75000', 13, 2]);
	stocked(l);
	expect(l.available).toBeNull();
});

it('offers tills for cash and banks for the rest, the branch first', () => {
	const acc = (id: string, type: string, branch_id: string | null, is_system = false) =>
		({ id, type, branch_id, is_system, is_active: true }) as unknown as CashAccount;
	const all = [
		acc('bca', 'bank', null),
		acc('kecil', 'cash', 'b1'),
		acc('toko', 'cash', 'b1', true),
		acc('jkt', 'cash', 'b2', true),
		acc('b1bank', 'bank', 'b1')
	];
	const ids = (m: 'cash' | 'qris' | 'credit') => accountsFor(m, all, 'b1').map((a) => a.id);
	expect(ids('cash')).toEqual(['toko', 'kecil']);
	expect(ids('qris')).toEqual(['b1bank', 'bca']);
	expect(ids('credit')).toEqual(['toko', 'kecil', 'b1bank', 'bca']);
});

it('gives the last piece back what is left', () => {
	const l = { qty: '3', line_amount: '29000', returned_qty: '0', returned_amount: '0' };
	expect(refundOf(l as StoreSaleLine, 1)).toBe(9667);
	const rest = { ...l, returned_qty: '1', returned_amount: '9667' } as StoreSaleLine;
	expect(refundOf(rest, 2)).toBe(19333);
});
