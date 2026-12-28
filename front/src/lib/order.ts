import type { Order, OrderStatus } from '@sa-ecommerce/api';

export type StepKey =
	'placed' | 'paid' | 'shipped' | 'received' | 'completed' | 'prepared' | 'pickedUp';

export interface OrderStep {
	key: StepKey;
	status: OrderStatus;
	/** When the order reached this step, if known. */
	at: string | null;
	done: boolean;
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

const DELIVERY: [StepKey, OrderStatus][] = [
	['placed', 'PENDING_PAYMENT'],
	['paid', 'PAID'],
	['shipped', 'SHIPPED'],
	['received', 'DELIVERED'],
	['completed', 'COMPLETED']
];
const PICKUP: [StepKey, OrderStatus][] = [
	['placed', 'PENDING_PAYMENT'],
	['paid', 'PAID'],
	['prepared', 'PROCESSING'],
	['pickedUp', 'DELIVERED'],
	['completed', 'COMPLETED']
];

export const isClosed = (s: OrderStatus) => RANK[s] < 0;

/** Every status change, oldest first; an order from before the history has its creation. */
export function orderEvents(o: OrderLike): OrderEvent[] {
	const h = (o.history ?? []).map((e) => ({ status: e.status as OrderStatus, at: e.at }));
	return h.length > 0 ? h : [{ status: 'PENDING_PAYMENT', at: o.created_at }];
}

/** The five steps of the order's path, with when each was reached. */
export function orderSteps(o: OrderLike): OrderStep[] {
	const events = orderEvents(o);
	const reached = (s: OrderStatus) => events.find((e) => e.status === s)?.at ?? null;
	const rank = RANK[o.status];
	return (o.is_pickup ? PICKUP : DELIVERY).map(([key, status]) => {
		const at =
			status === 'PENDING_PAYMENT' ? o.created_at : (reached(status) ?? stampOf(o, status));
		// A closed order keeps the steps it really reached.
		const done = rank < 0 ? status === 'PENDING_PAYMENT' || at !== null : rank >= RANK[status];
		return { key, status, at, done };
	});
}
