import { describe, expect, it } from 'vitest';
import type { Promotion } from '@sa-ecommerce/api';
import {
	checkPromotion,
	emptyPromotion,
	promotionActions,
	promotionForm,
	promotionInput
} from './promotions';

const saved: Promotion = {
	id: 'p1',
	kind: 'voucher',
	state: 'live',
	status: 'active',
	name: 'Hemat',
	description: '',
	translations: { en: { name: 'Save', description: '' } },
	starts_at: '2026-12-01T00:00:42Z',
	ends_at: null,
	priority: 5,
	is_combinable: false,
	is_listed: true,
	audience: 'everyone',
	tier_ids: [],
	scope: 'products',
	min_spend: '100000',
	min_quantity: 0,
	reward: 'percentage',
	percent: '12.5',
	amount: '0',
	max_discount: '50000',
	buy_quantity: 0,
	get_quantity: 0,
	usage_limit: 100,
	per_customer_limit: null,
	used: 0,
	discount_total: '0',
	created_at: '2026-12-01T00:00:00Z',
	code: '',
	voucher_count: 0,
	categories: [],
	products: [{ id: 'a', name: 'Kaos' }],
	excluded: [],
	customers: []
};

describe('promotion form', () => {
	it('keeps a saved promotion as it is', () => {
		const got = promotionInput(promotionForm(saved), saved);
		expect(got).toMatchObject({
			kind: 'voucher',
			translations: { en: { name: 'Save', description: '' } },
			// Not cut to the minute.
			starts_at: '2026-12-01T00:00:42Z',
			ends_at: null,
			priority: 5,
			is_combinable: false,
			product_ids: ['a'],
			min_spend: '100000',
			min_quantity: 0,
			percent: '12.5',
			amount: null,
			max_discount: '50000',
			usage_limit: 100,
			per_customer_limit: null
		});
	});

	it('keeps a code secret unless the admin shows it', () => {
		expect(emptyPromotion().listed).toBe(false);
		expect(promotionForm(saved).listed).toBe(true);
		// Turned into a voucher, an automatic promotion must not show its new code.
		expect(promotionForm({ ...saved, kind: 'auto' }).listed).toBe(false);
	});

	it('takes a comma in the percentage', () => {
		expect(promotionInput({ ...emptyPromotion(), percent: '7,5' }).percent).toBe('7.5');
	});

	it('finds what is missing', () => {
		const f = emptyPromotion();
		expect(checkPromotion(f)).toEqual(['name', 'percent']);
		f.name = 'Promo';
		f.percent = '10';
		expect(checkPromotion(f)).toEqual([]);
		expect(checkPromotion({ ...f, percent: '101' })).toEqual(['percent']);
		expect(checkPromotion({ ...f, ends: '2020-01-01T00:00' })).toEqual(['ends_at']);
		expect(checkPromotion({ ...f, scope: 'categories', audience: 'tiers' })).toEqual([
			'category_ids',
			'tier_ids'
		]);
		expect(checkPromotion({ ...f, reward: 'buy_x_get_y', buy: '0' })).toEqual(['buy_quantity']);
	});

	it('needs a code only to activate a voucher', () => {
		const f = { ...emptyPromotion(), name: 'Promo', percent: '10', kind: 'voucher' as const };
		expect(checkPromotion(f)).toEqual([]);
		expect(checkPromotion(f, true)).toEqual(['code']);
		expect(checkPromotion({ ...f, code: 'a b' })).toEqual(['code']);
		expect(checkPromotion({ ...f, code: 'hemat-50' }, true)).toEqual([]);
	});

	it('offers what the server allows', () => {
		expect(promotionActions({ status: 'draft', state: 'draft' })).toEqual(['activate']);
		expect(promotionActions({ status: 'active', state: 'live' })).toEqual(['pause', 'end']);
		expect(promotionActions({ status: 'active', state: 'ended' })).toEqual(['end']);
		expect(promotionActions({ status: 'paused', state: 'paused' })).toEqual(['activate', 'end']);
		expect(promotionActions({ status: 'ended', state: 'ended' })).toEqual([]);
	});
});
