import { describe, expect, it } from 'vitest';
import { isClosed, orderEvents, orderSteps } from './order';

const base = {
	status: 'SHIPPED' as const,
	is_pickup: false,
	created_at: '2026-12-27T14:53:00Z',
	paid_at: '2026-12-27T14:55:00Z',
	history: [
		{ status: 'PENDING_PAYMENT', at: '2026-12-27T14:53:00Z' },
		{ status: 'PAID', at: '2026-12-27T14:55:00Z' },
		{ status: 'PROCESSING', at: '2026-12-28T01:00:00Z' },
		{ status: 'SHIPPED', at: '2026-12-28T09:30:00Z' }
	]
};

describe('orderSteps', () => {
	it('marks the steps reached, with their times', () => {
		const s = orderSteps(base);
		expect(s.map((x) => x.key)).toEqual(['placed', 'paid', 'shipped', 'received', 'completed']);
		expect(s.map((x) => x.done)).toEqual([true, true, true, false, false]);
		expect(s[2].at).toBe('2026-12-28T09:30:00Z');
		expect(s[3].at).toBeNull();
	});

	it('uses the pick-up path', () => {
		const s = orderSteps({ ...base, status: 'PROCESSING', is_pickup: true });
		expect(s.map((x) => x.key)).toEqual(['placed', 'paid', 'prepared', 'pickedUp', 'completed']);
		expect(s.map((x) => x.done)).toEqual([true, true, true, false, false]);
	});

	it('counts a step done even when its history row is missing', () => {
		const s = orderSteps({ ...base, status: 'DELIVERED', history: [] });
		expect(s.map((x) => x.done)).toEqual([true, true, true, true, false]);
		expect(s[1].at).toBe(base.paid_at);
	});

	it('takes the delivery time from the order when the shopper confirmed from shipped', () => {
		const s = orderSteps({
			...base,
			status: 'COMPLETED',
			delivered_at: '2026-12-29T08:00:00Z',
			completed_at: '2026-12-29T08:00:00Z',
			history: [...base.history, { status: 'COMPLETED', at: '2026-12-29T08:00:00Z' }]
		});
		expect(s.map((x) => x.done)).toEqual([true, true, true, true, true]);
		expect(s[3].at).toBe('2026-12-29T08:00:00Z');
	});

	it('keeps only what a closed order reached', () => {
		const s = orderSteps({
			...base,
			status: 'CANCELLED',
			history: [...base.history.slice(0, 2), { status: 'CANCELLED', at: '2026-12-27T16:00:00Z' }]
		});
		expect(s.map((x) => x.done)).toEqual([true, true, false, false, false]);
		expect(isClosed('CANCELLED')).toBe(true);
		expect(isClosed('PAID')).toBe(false);
	});
});

describe('orderEvents', () => {
	it('falls back to the creation for orders without history', () => {
		expect(orderEvents({ ...base, history: null })).toEqual([
			{ status: 'PENDING_PAYMENT', at: base.created_at }
		]);
	});
});
