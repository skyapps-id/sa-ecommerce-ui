import { describe, expect, it } from 'vitest';
import type { AdminOrder } from '@sa-ecommerce/api';
import {
	cleanTracking,
	isOrderStatus,
	itemCount,
	itemsSummary,
	needsTracking,
	statusVariant,
	TRACKING_PATTERN
} from './orders';

const item = (product_name: string, quantity: number, variant_label = '') =>
	({ product_name, quantity, variant_label }) as AdminOrder['items'][number];

describe('orders helpers', () => {
	it('knows the statuses', () => {
		expect(isOrderStatus('PAID')).toBe(true);
		expect(isOrderStatus('paid')).toBe(false);
		expect(isOrderStatus(null)).toBe(false);
	});

	it('highlights orders waiting on the admin', () => {
		expect(statusVariant('PAID')).toBe('warning');
		expect(statusVariant('COMPLETED')).toBe('success');
		expect(statusVariant('EXPIRED')).toBe('muted');
	});

	it('summarises items on one line', () => {
		const more = (n: number) => `+${n}`;
		expect(itemsSummary({ items: [] }, more)).toBe('-');
		expect(itemsSummary({ items: [item('Kaos', 2, 'M')] }, more)).toBe('Kaos (M)');
		expect(itemsSummary({ items: [item('Kaos', 2), item('Topi', 1)] }, more)).toBe('Kaos +1');
		expect(itemCount({ items: [item('Kaos', 2), item('Topi', 1)] })).toBe(3);
	});

	it('cleans tracking numbers like the server', () => {
		expect(cleanTracking(' jne 12 34 ')).toBe('JNE1234');
		expect(TRACKING_PATTERN.test('JP-12/34.5')).toBe(true);
		expect(TRACKING_PATTERN.test('A<B')).toBe(false);
		expect(TRACKING_PATTERN.test('')).toBe(false);
	});

	it('lets the store courier ship without a tracking number', () => {
		expect(needsTracking({ courier_code: 'store' })).toBe(false);
		expect(needsTracking({ courier_code: 'kilat' })).toBe(true);
	});
});
