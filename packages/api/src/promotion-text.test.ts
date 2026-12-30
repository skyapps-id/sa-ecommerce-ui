import { describe, expect, it } from 'vitest';
import {
	promotionHeadline,
	promotionLine,
	promotionReward,
	promotionTerms,
	voucherReason,
	type PromotionTerms
} from './promotion-text';

const base: PromotionTerms = {
	reward: 'percentage',
	percent: '12.5',
	amount: '0',
	max_discount: null,
	buy_quantity: 0,
	get_quantity: 0,
	min_spend: '0',
	min_quantity: 0,
	scope: 'all',
	audience: 'everyone',
	per_customer_limit: null
};
const plain = (s: string) => s.replace(/\u00a0/g, ' ');

describe('promotion texts', () => {
	it('splits the reward for a ticket', () => {
		const of = (p: Partial<PromotionTerms>, locale?: 'id' | 'en') => {
			const h = promotionHeadline({ ...base, ...p }, locale);
			return [h.lead, plain(h.value)];
		};
		expect(of({})).toEqual(['Diskon', '12,5%']);
		expect(of({ reward: 'fixed_amount', amount: '5000' })).toEqual(['Potongan', 'Rp 5.000']);
		expect(of({ reward: 'buy_x_get_y', buy_quantity: 2, get_quantity: 1 }, 'en')).toEqual([
			'Buy 2',
			'Get 1 free'
		]);
		expect(of({ reward: 'free_shipping' })).toEqual(['', 'Gratis ongkir']);
	});

	it('says what kind of discount a line is', () => {
		const goods = { name: 'HP MURAH', code: 'HP-MURAH', shipping_discount: '0' };
		expect(promotionLine(goods)).toEqual({ label: 'Diskon voucher', detail: 'HP-MURAH' });
		expect(promotionLine({ ...goods, name: 'Gajian' }, 'en')).toEqual({
			label: 'Voucher discount',
			detail: 'Gajian · HP-MURAH'
		});
		expect(promotionLine({ ...goods, code: '' })).toEqual({
			label: 'Diskon promo',
			detail: 'HP MURAH'
		});
		expect(promotionLine({ ...goods, shipping_discount: '9000' }).label).toBe('Voucher ongkir');
		expect(promotionLine({ ...goods, code: '', shipping_discount: '9000' }).label).toBe(
			'Promo ongkir'
		);
	});

	it('names the reward', () => {
		expect(promotionReward(base)).toBe('Diskon 12,5%');
		expect(promotionReward(base, 'en')).toBe('12.5% off');
		expect(plain(promotionReward({ ...base, reward: 'fixed_amount', amount: '25000' }))).toBe(
			'Potongan Rp 25.000'
		);
		expect(
			promotionReward({ ...base, reward: 'buy_x_get_y', buy_quantity: 2, get_quantity: 1 }, 'en')
		).toBe('Buy 2 get 1 free');
		expect(promotionReward({ ...base, reward: 'free_shipping' })).toBe('Gratis ongkir');
	});

	it('lists only the conditions there are', () => {
		expect(promotionTerms(base)).toEqual([]);
		expect(
			promotionTerms({
				...base,
				max_discount: '50000',
				min_spend: '100000',
				min_quantity: 3,
				scope: 'categories',
				audience: 'new_customers',
				per_customer_limit: 1
			}).map(plain)
		).toEqual([
			'Maks. Rp 50.000',
			'Min. belanja Rp 100.000',
			'Min. 3 barang',
			'Kategori tertentu',
			'Khusus pesanan pertama',
			'Maks. 1x per pelanggan'
		]);
	});

	it('says what is missing', () => {
		expect(plain(voucherReason({ reason: 'min_spend', missing_amount: '20000' }, 'en'))).toBe(
			'Spend Rp 20.000 more to use this voucher.'
		);
		expect(voucherReason({ reason: 'min_quantity', missing_quantity: 2 })).toContain('2 barang');
		expect(voucherReason({ reason: 'used_up' })).toBe('Kuota voucher ini sudah habis.');
	});
});
