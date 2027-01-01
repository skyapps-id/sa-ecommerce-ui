import { describe, expect, it } from 'vitest';
import {
	deliveringAt,
	isClosed,
	orderEvents,
	orderJourney,
	payable,
	payChoices,
	payGroups
} from './order';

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

	it('starts a pay-at-the-door order as confirmed, without a payment step', () => {
		const cod = { ...base, is_cod: true, paid_at: null, history: [] };
		expect(states({ ...cod, status: 'CONFIRMED' })).toEqual([
			'CONFIRMED:current',
			'PROCESSING:next',
			'SHIPPED:next',
			'DELIVERED:next',
			'COMPLETED:next'
		]);
		// Paid on arrival changes nothing about the steps.
		expect(states({ ...cod, status: 'DELIVERED', paid_at: base.paid_at })[0]).toBe(
			'CONFIRMED:done'
		);
		expect(states({ ...cod, status: 'CANCELLED' })).toEqual([
			'CONFIRMED:done',
			'CANCELLED:current'
		]);
		expect(orderEvents(cod)).toEqual([{ status: 'CONFIRMED', at: base.created_at }]);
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

describe('payChoices', () => {
	const names = { cod: 'COD', online: 'Online' };
	const qris = { code: 'Q', name: 'QRIS', kind: 'qris' as const, min_amount: '0' };

	it('adds paying at the door only where it is allowed', () => {
		expect(payChoices([qris], false, names)).toEqual([qris]);
		expect(payChoices([qris], true, names).map((c) => c.code)).toEqual(['Q', 'cod']);
	});

	it('knows which totals are too small', () => {
		const transfer = { ...qris, min_amount: '10000' };
		expect(['9999', '10000'].map((v) => payable(transfer, v))).toEqual([false, true]);
		expect(payable({ code: 'cod', name: 'COD', kind: 'cod' }, '1')).toBe(true);
	});

	it('keeps paying online possible when the gateway asks on its own page', () => {
		expect(payChoices([], false, names)).toEqual([]);
		expect(payChoices([], true, names).map((c) => c.code)).toEqual(['', 'cod']);
	});
});

describe('payGroups', () => {
	it('puts the choices under their type, the rest last', () => {
		const kinds = ['card', 'qris', 'va', 'ewallet', 'va', 'transfer', 'store', 'cod'] as const;
		const choices = kinds.map((kind, i) => ({ code: `${kind}${i}`, name: kind, kind }));
		expect(payGroups(choices).map((g) => [g.group, ...g.choices.map((c) => c.code)])).toEqual([
			['instant', 'qris1', 'ewallet3'],
			['va', 'va2', 'va4'],
			['transfer', 'transfer5'],
			['store', 'store6'],
			['other', 'card0', 'cod7']
		]);
		expect(payGroups([])).toEqual([]);
	});
});

describe('orderEvents', () => {
	it('falls back to the creation for orders without history', () => {
		expect(orderEvents({ ...base, history: null })).toEqual([
			{ status: 'PENDING_PAYMENT', at: base.created_at }
		]);
	});
});

describe('deliveringAt', () => {
	const event = (status: string, at: string) => ({ status, at, location: '', note: '' });
	const of = (status: string, heading: boolean | null, ...events: ReturnType<typeof event>[]) =>
		deliveringAt({
			status,
			driver: heading === null ? null : { name: 'Amrul', heading },
			shipment: { events }
		} as unknown as Parameters<typeof deliveringAt>[0]);
	const out = event('out_for_delivery', '2026-12-31T02:00:00Z');
	const taken = event('picked_up', '2026-12-31T01:00:00Z');

	it('is the time the courier set out', () => {
		expect(of('SHIPPED', true, out, taken)).toBe(out.at);
		expect(of('SHIPPED', null, out, taken)).toBe(out.at);
		expect(of('DELIVERED', null, out, taken)).toBe(out.at);
	});
	it('is nothing before, elsewhere first, or after a failed try', () => {
		expect(of('SHIPPED', false, taken)).toBeNull();
		expect(of('SHIPPED', false, out, taken)).toBeNull();
		expect(of('SHIPPED', null, event('delivery_failed', '2026-12-31T03:00:00Z'), out)).toBeNull();
		expect(of('CANCELLED', null, out)).toBeNull();
	});
});
