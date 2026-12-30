import { describe, expect, it } from 'vitest';
import { isNews } from './order-events';

describe('isNews', () => {
	const now = Date.parse('2026-12-30T10:00:00Z');
	it('tells about an order paid just now', () => {
		expect(
			isNews(
				{ created_at: '2026-12-30T09:58:30Z', status: 'PAID', paid_at: '2026-12-30T09:59:30Z' },
				now
			)
		).toBe(true);
	});
	it('tells about an order to be paid at the door, from when it was placed', () => {
		const o = { status: 'CONFIRMED', paid_at: null } as const;
		expect(isNews({ ...o, created_at: '2026-12-30T09:59:30Z' }, now)).toBe(true);
		expect(isNews({ ...o, created_at: '2026-12-30T09:00:00Z' }, now)).toBe(false);
	});
	it('stays quiet about anything else', () => {
		expect(
			isNews(
				{ created_at: '2026-12-30T09:58:30Z', status: 'PAID', paid_at: '2026-12-30T09:00:00Z' },
				now
			)
		).toBe(false);
		expect(
			isNews({ created_at: '2026-12-30T09:58:30Z', status: 'PENDING_PAYMENT', paid_at: null }, now)
		).toBe(false);
		expect(
			isNews(
				{
					created_at: '2026-12-30T09:58:30Z',
					status: 'PROCESSING',
					paid_at: '2026-12-30T09:59:30Z'
				},
				now
			)
		).toBe(false);
	});
});
