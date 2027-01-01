import { describe, expect, it } from 'vitest';
import type { OpenSale } from '@sa-ecommerce/api';
import {
	addDays,
	allocationsOf,
	daysBetween,
	findDebtors,
	owedBranches,
	spread
} from './receivables';

describe('receivables', () => {
	it('counts days over the end of a year', () => {
		expect(addDays('2026-12-15', 30)).toBe('2027-01-14');
		expect(daysBetween('2026-12-15', '2027-01-14')).toBe(30);
		expect(daysBetween('2027-01-02', '2027-01-01')).toBe(-1);
	});

	it('names each branch once', () => {
		const sale = (branch_id: string, branch: string) => ({ branch_id, branch }) as OpenSale;
		expect(owedBranches([sale('a', 'Pusat'), sale('b', 'Jakarta'), sale('a', 'Pusat')])).toEqual([
			{ id: 'a', name: 'Pusat' },
			{ id: 'b', name: 'Jakarta' }
		]);
	});

	it('leaves out sales that get nothing', () => {
		expect(allocationsOf({ a: '50.000', b: '', c: '0' })).toEqual([
			{ store_sale_id: 'a', amount: '50000' }
		]);
	});
});

describe('findDebtors', () => {
	const rows = [
		{ customer: 'Fitri Permana', phone: '081200009507' },
		{ customer: 'Toko 88', phone: '' }
	];
	it.each([
		['', ['Fitri Permana', 'Toko 88']],
		[' fitri ', ['Fitri Permana']],
		['9507', ['Fitri Permana']],
		['+62 812-0000', ['Fitri Permana']],
		['88', ['Toko 88']],
		['-', []],
		['budi', []]
	])('"%s" finds %j', (query, want) => {
		expect(findDebtors(rows, query).map((r) => r.customer)).toEqual(want);
	});
});

describe('spread', () => {
	const sales = [
		{ id: 'a', owed_amount: '50000.00' },
		{ id: 'b', owed_amount: '80000.00' }
	];
	it.each([
		[0, {}],
		[30000, { a: '30000' }],
		[50000, { a: '50000' }],
		[70000, { a: '50000', b: '20000' }],
		[900000, { a: '50000', b: '80000' }]
	])('%d pays the first sale first', (amount, want) => {
		expect(spread(amount, sales)).toEqual(want);
	});
});
