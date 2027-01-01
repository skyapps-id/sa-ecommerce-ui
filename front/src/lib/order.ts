import {
	compareMoney,
	type Order,
	type OrderPayment,
	type OrderStatus,
	type PaymentMethodOption
} from '@sa-ecommerce/api';

/** The payment method that pays the driver at the door (server RFC 0023). */
export const COD = 'cod';

/** A way to pay on the checkout: one of the gateway's, or at the door. */
export interface PayChoice extends Pick<PaymentMethodOption, 'code' | 'name'> {
	kind: PaymentMethodOption['kind'] | 'cod';
	/** The smallest total it can pay. */
	min_amount?: string;
}

/** Whether a total is large enough for a way to pay. */
export const payable = (c: PayChoice, total: string) =>
	!c.min_amount || compareMoney(total, c.min_amount) >= 0;

/** How an order was paid, in the shopper's words. */
export const paidWith = (
	p: Pick<OrderPayment, 'method' | 'transfer'>,
	names: { methods: Record<string, string>; transfer: { name: (bank: string) => string } }
): string =>
	p.transfer
		? names.transfer.name(p.transfer.bank_name)
		: (names.methods[p.method ?? ''] ?? p.method ?? '');

/**
 * What the shopper chooses from. Without the gateway's own list, paying at the
 * door stands beside one choice for the gateway's page.
 */
export function payChoices(
	methods: PaymentMethodOption[],
	cod: boolean,
	names: { cod: string; online: string }
): PayChoice[] {
	if (!cod) return methods;
	const online: PayChoice[] =
		methods.length > 0 ? methods : [{ code: '', name: names.online, kind: 'online' }];
	return [...online, { code: COD, name: names.cod, kind: 'cod' }];
}

/** The headings the ways to pay stand under. */
export type PayGroup = 'transfer' | 'va' | 'instant' | 'store' | 'other';

const PAY_GROUP: Record<PayChoice['kind'], PayGroup> = {
	transfer: 'transfer',
	va: 'va',
	qris: 'instant',
	ewallet: 'instant',
	store: 'store',
	card: 'other',
	online: 'other',
	cod: 'other'
};

/** The choices by type, types in the order the store lists them and the rest last. */
export function payGroups(choices: PayChoice[]): { group: PayGroup; choices: PayChoice[] }[] {
	const groups = new Map<PayGroup, PayChoice[]>();
	for (const c of choices) {
		const group = PAY_GROUP[c.kind] ?? 'other';
		groups.set(group, [...(groups.get(group) ?? []), c]);
	}
	return [...groups]
		.map(([group, choices]) => ({ group, choices }))
		.sort((a, b) => Number(a.group === 'other') - Number(b.group === 'other'));
}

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
	Partial<
		Pick<Order, 'is_cod' | 'processing_at' | 'shipped_at' | 'delivered_at' | 'completed_at'>
	> & {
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
	CONFIRMED: 1,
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
// Paid at the door: it goes ahead without waiting for money (server RFC 0023).
const AT_THE_DOOR: OrderStatus[] = ['CONFIRMED', ...DELIVERY.slice(2)];

/** The status an order starts with. */
const firstOf = (o: OrderLike): OrderStatus => (o.is_cod ? 'CONFIRMED' : 'PENDING_PAYMENT');

export const isClosed = (s: OrderStatus) => RANK[s] < 0;

/** Every status change, oldest first; an order from before the history has its creation. */
export function orderEvents(o: OrderLike): OrderEvent[] {
	const h = (o.history ?? []).map((e) => ({ status: e.status as OrderStatus, at: e.at }));
	return h.length > 0 ? h : [{ status: firstOf(o), at: o.created_at }];
}

/**
 * The order's whole path, oldest first: what happened, where it is now and what
 * comes next. A closed order shows only what it reached, then how it ended.
 */
export function orderJourney(o: OrderLike): JourneyStep[] {
	const events = orderEvents(o);
	const reached = (s: OrderStatus) =>
		s === firstOf(o) ? o.created_at : (events.find((e) => e.status === s)?.at ?? stampOf(o, s));
	const steps = o.is_cod ? AT_THE_DOOR : o.is_pickup ? PICKUP : DELIVERY;
	const path = steps.map((status) => ({ status, at: reached(status) }));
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

/**
 * When the courier set out for this door, null while they are not on their way:
 * driving to another address first, or gone back after a failed try.
 */
export function deliveringAt(o: Pick<Order, 'status' | 'shipment' | 'driver'>): string | null {
	const events = o.shipment?.events ?? [];
	if (o.status === 'SHIPPED') {
		if (o.driver && !o.driver.heading) return null;
		return events[0]?.status === 'out_for_delivery' ? events[0].at : null;
	}
	if (o.status !== 'DELIVERED' && o.status !== 'COMPLETED') return null;
	return events.find((e) => e.status === 'out_for_delivery')?.at ?? null;
}
