import { describe, expect, it } from 'vitest';
import { isNews } from './order-events';

describe('isNews', () => {
	const now = Date.parse('2026-12-30T10:00:00Z');
	it('tells about an order paid just now', () => {
		expect(isNews({ status: 'PAID', paid_at: '2026-12-30T09:59:30Z' }, now)).toBe(true);
	});
	it('stays quiet about anything else', () => {
		expect(isNews({ status: 'PAID', paid_at: '2026-12-30T09:00:00Z' }, now)).toBe(false);
		expect(isNews({ status: 'PENDING_PAYMENT', paid_at: null }, now)).toBe(false);
		expect(isNews({ status: 'PROCESSING', paid_at: '2026-12-30T09:59:30Z' }, now)).toBe(false);
	});
});
