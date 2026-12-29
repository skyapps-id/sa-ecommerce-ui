import type { Order, OrderStatus } from '@sa-ecommerce/api';

export interface JourneyStep {
	status: OrderStatus;
	/** When the order reached this step, if known. */
	at: string | null;
	state: 'done' | 'current' | 'next';
}

export interface OrderEvent {
	status: OrderStatus;
	at: string;
}

type OrderLike = Pick<Order, 'status' | 'is_pickup' | 'created_at' | 'paid_at'> &
	Partial<Pick<Order, 'processing_at' | 'shipped_at' | 'delivered_at' | 'completed_at'>> & {
		history?: { status: string; at: string }[] | null;
	};

/** When the order says it reached a status, for steps without a history row. */
function stampOf(o: OrderLike, s: OrderStatus): string | null {
	switch (s) {
		case 'PAID':
			return o.paid_at ?? null;
		case 'PROCESSING':
			return o.processing_at ?? null;
		case 'SHIPPED':
			return o.shipped_at ?? null;
		case 'DELIVERED':
			// Also set when the shopper confirmed receipt straight from SHIPPED.
			return o.delivered_at ?? null;
		case 'COMPLETED':
			return o.completed_at ?? null;
		default:
			return null;
	}
}

// How far along the happy path a status is; closed orders are off it.
const RANK: Record<OrderStatus, number> = {
	PENDING_PAYMENT: 0,
	PAID: 1,
	PROCESSING: 2,
	SHIPPED: 3,
	DELIVERED: 4,
	COMPLETED: 5,
	EXPIRED: -1,
	CANCELLED: -1
};

const DELIVERY: OrderStatus[] = [
	'PENDING_PAYMENT',
	'PAID',
	'PROCESSING',
	'SHIPPED',
	'DELIVERED',
	'COMPLETED'
];
// Collected at the store: never handed to a courier.
const PICKUP = DELIVERY.filter((s) => s !== 'SHIPPED');

export const isClosed = (s: OrderStatus) => RANK[s] < 0;

/** Every status change, oldest first; an order from before the history has its creation. */
export function orderEvents(o: OrderLike): OrderEvent[] {
	const h = (o.history ?? []).map((e) => ({ status: e.status as OrderStatus, at: e.at }));
	return h.length > 0 ? h : [{ status: 'PENDING_PAYMENT', at: o.created_at }];
}

/**
 * The order's whole path, oldest first: what happened, where it is now and what
 * comes next. A closed order shows only what it reached, then how it ended.
 */
export function orderJourney(o: OrderLike): JourneyStep[] {
	const events = orderEvents(o);
	const reached = (s: OrderStatus) =>
		s === 'PENDING_PAYMENT'
			? o.created_at
			: (events.find((e) => e.status === s)?.at ?? stampOf(o, s));
	const path = (o.is_pickup ? PICKUP : DELIVERY).map((status) => ({ status, at: reached(status) }));
	if (isClosed(o.status)) {
		return [
			...path.filter((s) => s.at).map((s) => ({ ...s, state: 'done' as const })),
			{ status: o.status, at: reached(o.status), state: 'current' }
		];
	}
	const rank = RANK[o.status];
	return path.map((s) => ({
		...s,
		state: s.status === o.status ? 'current' : RANK[s.status] < rank ? 'done' : 'next'
	}));
}
