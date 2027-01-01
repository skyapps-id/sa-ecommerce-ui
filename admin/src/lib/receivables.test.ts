import { describe, expect, it } from 'vitest';
import type { OpenSale } from '@sa-ecommerce/api';
import { addDays, allocationsOf, daysBetween, owedBranches } from './receivables';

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
