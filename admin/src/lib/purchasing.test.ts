import { describe, expect, it } from 'vitest';
import {
	lastPriceIn,
	marginPct,
	moneyInput,
	readyToPrice,
	toPurchaseInput,
	type PurchaseForm,
	type PurchaseLineDraft
} from './purchasing';

const line = (over: Partial<PurchaseLineDraft> = {}): PurchaseLineDraft => ({
	key: 'k',
	variantId: 'v1',
	productId: 'p1',
	label: 'Kaos',
	sku: 'K1',
	lotTracked: false,
	units: [{ id: 'u1', code: 'PCS', factor: '1' }],
	unitId: 'u1',
	qty: '10',
	bonus: '',
	price: '10000',
	discountKind: 'amount',
	discount: '',
	batchCode: '',
	expiry: '',
	lastCost: '',
	priceAuto: false,
	...over
});

const form = (over: Partial<PurchaseForm> = {}): PurchaseForm => ({
	supplierId: 's1',
	invoiceNo: ' INV-1 ',
	warehouseId: 'w1',
	date: '2026-12-29',
	paymentType: 'credit',
	cashAccountId: 'c1',
	dueDate: '',
	taxMode: 'none',
	taxInvoice: '5000',
	discountKind: 'amount',
	discount: '',
	shipping: '',
	notes: '',
	lines: [line()],
	...over
});

describe('moneyInput', () => {
	it.each([
		['150.000', '150000'],
		['Rp 25.000', '25000'],
		['007', '7'],
		['', ''],
		['1,5', ''],
		['abc', '']
	])('%s -> %s', (s, want) => expect(moneyInput(s)).toBe(want));
});

describe('toPurchaseInput', () => {
	it('drops the cash account on credit and the tax invoice without tax', () => {
		const out = toPurchaseInput(form());
		expect(out.cash_account_id).toBeUndefined();
		expect(out.tax_invoice_amount).toBeUndefined();
		expect(out.supplier_invoice_no).toBe('INV-1');
		expect(out.lines[0]).toEqual({
			variant_id: 'v1',
			qty: '10',
			unit_price: '10000',
			unit_id: 'u1'
		});
	});

	it('sends the cash account on cash and line extras when filled', () => {
		const out = toPurchaseInput(
			form({
				paymentType: 'cash',
				taxMode: 'excluded',
				shipping: '9.000',
				lines: [
					line({
						bonus: '1',
						discount: '10',
						discountKind: 'percent',
						lotTracked: true,
						batchCode: ' B1 ',
						expiry: '2027-01-31'
					})
				]
			})
		);
		expect(out.cash_account_id).toBe('c1');
		expect(out.tax_invoice_amount).toBe('5000');
		expect(out.shipping_amount).toBe('9000');
		expect(out.lines[0]).toMatchObject({
			bonus_qty: '1',
			discount_kind: 'percent',
			discount_value: '10',
			batch_code: 'B1',
			expiry_date: '2027-01-31'
		});
	});
});

describe('readyToPrice', () => {
	it('needs a quantity and a price on every line', () => {
		expect(readyToPrice([])).toBe(false);
		expect(readyToPrice([line()])).toBe(true);
		expect(readyToPrice([line(), line({ price: '' })])).toBe(false);
		expect(readyToPrice([line({ qty: '0' })])).toBe(false);
		expect(readyToPrice([line({ price: '0' })])).toBe(true);
	});
});

describe('marginPct', () => {
	it('is the share of the price left over cost', () => {
		expect(marginPct('100000', '75000')).toBe(25);
		expect(marginPct('30000', '35000')).toBe(-16.7);
		expect(marginPct('100000', null)).toBeNull();
		expect(marginPct('0', '1')).toBeNull();
	});
});

describe('lastPriceIn', () => {
	it('scales the base-unit price by the unit factor', () => {
		const units = [
			{ id: 'pcs', code: 'PCS', factor: '1' },
			{ id: 'dus', code: 'DUS', factor: '12' }
		];
		expect(lastPriceIn({ lastCost: '10000.0000', units, unitId: 'pcs' })).toBe('10000');
		expect(lastPriceIn({ lastCost: '10000.0000', units, unitId: 'dus' })).toBe('120000');
		expect(lastPriceIn({ lastCost: '833.3333', units, unitId: 'dus' })).toBe('10000');
		expect(lastPriceIn({ lastCost: '', units, unitId: 'pcs' })).toBe('');
	});
});
