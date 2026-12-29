import { describe, expect, it } from 'vitest';
import { isClosed, orderEvents, orderJourney } from './order';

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

describe('orderJourney', () => {
	const states = (o: Parameters<typeof orderJourney>[0]) =>
		orderJourney(o).map((x) => `${x.status}:${x.state}`);

	it('shows what happened, where it is and what comes next', () => {
		const s = orderJourney(base);
		expect(states(base)).toEqual([
			'PENDING_PAYMENT:done',
			'PAID:done',
			'PROCESSING:done',
			'SHIPPED:current',
			'DELIVERED:next',
			'COMPLETED:next'
		]);
		expect(s[3].at).toBe('2026-12-28T09:30:00Z');
		expect(s[4].at).toBeNull();
	});

	it('leaves shipping out for a pick-up order', () => {
		expect(states({ ...base, status: 'PROCESSING', is_pickup: true })).toEqual([
			'PENDING_PAYMENT:done',
			'PAID:done',
			'PROCESSING:current',
			'DELIVERED:next',
			'COMPLETED:next'
		]);
	});

	it('counts a step done even when its history row is missing', () => {
		const s = orderJourney({ ...base, status: 'DELIVERED', history: [] });
		expect(s.map((x) => x.state)).toEqual(['done', 'done', 'done', 'done', 'current', 'next']);
		expect(s[1].at).toBe(base.paid_at);
	});

	it('takes the delivery time from the order when the shopper confirmed from shipped', () => {
		const s = orderJourney({
			...base,
			status: 'COMPLETED',
			delivered_at: '2026-12-29T08:00:00Z',
			completed_at: '2026-12-29T08:00:00Z',
			history: [...base.history, { status: 'COMPLETED', at: '2026-12-29T08:00:00Z' }]
		});
		expect(s.at(-1)?.state).toBe('current');
		expect(s[4]).toMatchObject({ state: 'done', at: '2026-12-29T08:00:00Z' });
	});

	it('ends a closed order with how it closed, without next steps', () => {
		const closed = {
			...base,
			status: 'CANCELLED' as const,
			history: [...base.history.slice(0, 2), { status: 'CANCELLED', at: '2026-12-27T16:00:00Z' }]
		};
		expect(states(closed)).toEqual(['PENDING_PAYMENT:done', 'PAID:done', 'CANCELLED:current']);
		expect(orderJourney(closed)[2].at).toBe('2026-12-27T16:00:00Z');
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
