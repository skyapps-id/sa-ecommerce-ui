import { describe, expect, it } from 'vitest';
import type { FlashVariant } from '@sa-ecommerce/api';
import {
	checkForm,
	digits,
	discountOf,
	emptyForm,
	rowFromVariant,
	soldPercent,
	toInput
} from './flashsales';

const variant: FlashVariant = {
	variant_id: 'v1',
	product_id: 'p1',
	product_name: 'Kaos',
	variant_label: 'M',
	sku: 'K-M',
	image_url: null,
	price: '75000',
	available: 4,
	product_status: 'active',
	for_sale: true
};

describe('flash sale form', () => {
	it('starts at the next full hour for two hours', () => {
		const f = emptyForm(new Date(2026, 11, 29, 10, 25));
		expect(f.starts).toBe('2026-12-29T11:00');
		expect(f.ends).toBe('2026-12-29T13:00');
	});

	it('suggests 20% off and a quota within stock', () => {
		const row = rowFromVariant(variant);
		expect(row.flash_price).toBe('60000');
		expect(row.quota).toBe('4');
		expect(discountOf(row)).toBe(20);
		expect(discountOf({ price: '75000', flash_price: '80000' })).toBeNull();
		expect(digits('Rp 49.000')).toBe('49000');
	});

	it('checks like the server, keyed by field', () => {
		const now = new Date(2026, 11, 29, 10, 0);
		const f = { ...emptyForm(now), title: 'Siang', items: [rowFromVariant(variant)] };
		expect(checkForm(f, now)).toEqual({});

		f.items[0].flash_price = '75000';
		f.items[0].quota = '0';
		f.items[0].limit = '100';
		expect(checkForm(f, now)).toEqual({
			'items[0].flash_price': 'notCheaper',
			'items[0].quota': 'quota',
			'items[0].per_customer_limit': 'limit'
		});

		// A saved (locked) price is not compared again; quota may not drop below sold.
		f.items[0] = {
			...rowFromVariant(variant),
			saved_price: '75000',
			flash_price: '75000',
			sold: 3,
			quota: '2'
		};
		expect(checkForm(f, now)).toEqual({ 'items[0].quota': 'quotaBelowSold' });

		expect(checkForm({ ...f, title: ' ', ends: f.starts, items: [] }, now)).toEqual({
			title: 'title',
			ends_at: 'schedule',
			items: 'noItems'
		});
	});

	it('builds the request', () => {
		const f = { ...emptyForm(), title: ' Siang ', items: [rowFromVariant(variant)] };
		f.items[0].limit = '2';
		const input = toInput(f);
		expect(input.title).toBe('Siang');
		expect(input.items).toEqual([
			{ variant_id: 'v1', flash_price: '60000', quota: 4, per_customer_limit: 2 }
		]);
		expect(new Date(input.starts_at).getMinutes()).toBe(0);
		expect(soldPercent(2, 3)).toBe(66);
	});
});
