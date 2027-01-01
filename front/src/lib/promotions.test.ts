import { describe, expect, it } from 'vitest';
import {
	daysLeft,
	canPick,
	codesOf,
	discountRows,
	fullShipping,
	hintProgress,
	togglePick
} from './promotions';

describe('voucher codes', () => {
	it('cleans what the browser sends', () => {
		expect(codesOf(' hemat50, HEMAT50,,ongkir ')).toEqual(['HEMAT50', 'ONGKIR']);
		expect(codesOf(['a', 1, null, 'b'])).toEqual(['A', 'B']);
		expect(codesOf(undefined)).toEqual([]);
		expect(codesOf('a,b,c,d,e,f')).toHaveLength(5);
	});

	const goods = { code: 'A', reward: 'percentage', reason: '' } as const;
	const goods2 = { code: 'B', reward: 'fixed_amount', reason: '' } as const;
	const shipping = { code: 'S', reward: 'free_shipping', reason: 'needs_delivery' } as const;

	it('keeps one goods and one shipping voucher', () => {
		const all = [goods, goods2, shipping];
		expect(togglePick(['A'], shipping, all)).toEqual(['A', 'S']);
		expect(togglePick(['A', 'S'], goods2, all)).toEqual(['S', 'B']);
		expect(togglePick(['S', 'B'], goods2, all)).toEqual(['S']);
	});

	it('allows a shipping voucher before a delivery is chosen', () => {
		expect(canPick(shipping)).toBe(true);
		expect(canPick({ ...goods, reason: 'min_spend' })).toBe(false);
	});
});

describe('order discounts', () => {
	const names = { discount: 'Diskon', uniqueCode: 'Kode unik' };
	const promotions = [
		{ promotion_id: '1', name: 'Akhir Tahun', code: '', discount: '10000', shipping_discount: '0' },
		{ promotion_id: '2', name: 'Ongkir', code: 'S', discount: '0', shipping_discount: '9000' }
	];

	it('shows the full delivery fee and each promotion', () => {
		expect(fullShipping({ shipping_cost: '1000', promotions })).toBe('10000');
		expect(discountRows({ discount: '10000', promotions, unique_code: '0' }, names, 'id')).toEqual([
			{ label: 'Diskon promo', detail: 'Akhir Tahun', amount: '10000' },
			{ label: 'Voucher ongkir', detail: 'Ongkir · S', amount: '9000' }
		]);
	});

	it('falls back to the total', () => {
		expect(
			discountRows({ discount: '500', promotions: [], unique_code: '0' }, names, 'id')
		).toEqual([{ label: 'Diskon', detail: '', amount: '500' }]);
		expect(discountRows({ discount: '0', promotions: [], unique_code: '0' }, names, 'id')).toEqual(
			[]
		);
	});

	it("keeps a transfer's unique code apart from discounts", () => {
		const code = { label: 'Kode unik', detail: '', amount: '123' };
		const only = { discount: '123', promotions: [], unique_code: '123' };
		expect(discountRows(only, names, 'id')).toEqual([code]);
		expect(discountRows({ ...only, discount: '10123', promotions }, names, 'id')).toHaveLength(3);
	});

	it('measures the way to a minimum spend', () => {
		expect(hintProgress({ min_spend: '200000', missing_amount: '50000' })).toBe(75);
		expect(hintProgress({ min_spend: '0', missing_amount: '0' })).toBeNull();
	});
});

describe('daysLeft', () => {
	it('counts days on the store calendar', () => {
		// 23:59 and 00:30 in Jakarta.
		const end = '2026-12-31T23:59:00+07:00';
		expect(daysLeft(end, new Date('2026-12-31T00:30:00+07:00'))).toBe(0);
		expect(daysLeft(end, new Date('2026-12-30T23:59:00+07:00'))).toBe(1);
		expect(daysLeft(end, new Date('2026-12-28T10:00:00+07:00'))).toBe(3);
	});
});
