import { describe, expect, it } from 'vitest';
import type { StockRow } from '@sa-ecommerce/api';
import { bumpLine, docHref, docLinks, newLine, toLineInput } from './stockdocs';

const row = {
	variant_id: 'v1',
	sku: 'UHT-1',
	product_name: 'Susu UHT',
	variant_label: '',
	lot_tracked: true
} as StockRow;
const units = [
	{ id: 'pcs', code: 'PCS', factor: '1' },
	{ id: 'dus', code: 'DUS', factor: '12' }
];

describe('stock document lines', () => {
	it('links ledger references to their documents', () => {
		expect(docHref('order', 'x', 'SA-1')).toBe('/orders/SA-1');
		expect(docHref('stock_transfer', 't1', 'TRF-1')).toBe('/stock-transfers/t1');
		expect(docHref('purchase', 'p', 'P')).toBe('/purchases/p');
		expect(docHref('store_sale', 's', 'SO-1')).toBe('/store-sales/s');
		expect(docHref('store_sale_return', 'r', 'RO-1')).toBe('/store-sales?search=RO-1');
		expect(docHref('receivable_payment', 'p', 'PP-1')).toBe(
			'/receivables?tab=payments&search=PP-1'
		);
		expect(docHref('purchase_return', 'r', 'RB')).toBe('/purchase-returns/r');
		expect(docHref('marketplace_order', 'm', '2601')).toBe('/marketplace/orders/m');
		expect(docHref('marketplace_settlement', 'm', '2601')).toBe('/marketplace/orders/m');
		expect(docHref('marketplace_return', 'r', '2601')).toBe('/marketplace/orders?search=2601');
		expect(docHref('cash_account', 'c', 'K')).toBeNull();
	});

	it('links each order of a payment on its own', () => {
		expect(docLinks('order_payment', 'p', 'SA-1, SA-2')).toEqual([
			{ number: 'SA-1', href: '/orders/SA-1' },
			{ number: 'SA-2', href: '/orders/SA-2' }
		]);
		expect(docLinks('purchase', 'p', 'P, 1')).toEqual([{ number: 'P, 1', href: '/purchases/p' }]);
		expect(docLinks('cash_opening', null, 'Kas')).toEqual([{ number: 'Kas', href: null }]);
	});

	it('sends a new batch with cost for incoming adjustment lines', () => {
		const l = newLine(row, units);
		Object.assign(l, {
			unitId: 'dus',
			qty: '2',
			cost: '60.000'.replace('.', ''),
			batchCode: ' B1 ',
			expiry: '2027-03-31'
		});
		expect(toLineInput(l, 'adjustment')).toEqual({
			variant_id: 'v1',
			unit_id: 'dus',
			qty: '2',
			reason: 'found',
			unit_cost: '60000',
			batch_code: 'B1',
			expiry_date: '2027-03-31'
		});
	});

	it('drops cost and new batches where they do not apply', () => {
		const l = newLine(row, units, 'damage');
		Object.assign(l, { qty: '1,5', cost: '100', batchCode: 'B9' });
		expect(toLineInput(l, 'adjustment')).toEqual({
			variant_id: 'v1',
			unit_id: 'pcs',
			qty: '1.5',
			reason: 'damage'
		});
		Object.assign(l, { batchId: 'b1' });
		expect(toLineInput(l, 'transfer')).toEqual({
			variant_id: 'v1',
			unit_id: 'pcs',
			qty: '1.5',
			batch_id: 'b1'
		});
	});
});

describe('bumpLine', () => {
	const units = [
		{ id: 'pcs', code: 'PCS', factor: '1' },
		{ id: 'dus', code: 'DUS', factor: '12' }
	];
	it('adds one to the line in the base unit', () => {
		const lines = [
			{ variantId: 'a', units, unitId: 'dus', qty: '2' },
			{ variantId: 'a', units, unitId: 'pcs', qty: '' }
		];
		expect(bumpLine(lines, 'a')).toBe(true);
		expect(bumpLine(lines, 'a')).toBe(true);
		expect(lines.map((l) => l.qty)).toEqual(['2', '2']);
	});
	it('leaves other lines alone', () => {
		const lines = [
			{ variantId: 'a', units, unitId: 'dus', qty: '2' },
			{ variantId: 'b', units, unitId: 'pcs', qty: 'x' }
		];
		expect(bumpLine(lines, 'a')).toBe(false);
		expect(bumpLine(lines, 'b')).toBe(false);
		expect(lines.map((l) => l.qty)).toEqual(['2', 'x']);
	});
});
