import type {
	AdminOrder,
	CourierBooking,
	OrderStatus,
	RefundStatus,
	ShipmentStep
} from '@sa-ecommerce/api';
import type { BadgeVariant } from '@sa-ecommerce/ui/components/ui/badge/badge.svelte';

/** Status filter in workflow order: what needs the admin first. */
export const STATUS_FILTERS: OrderStatus[] = [
	'PAID',
	'CONFIRMED',
	'PROCESSING',
	'SHIPPED',
	'DELIVERED',
	'COMPLETED',
	'PENDING_PAYMENT',
	'CANCELLED',
	'EXPIRED'
];

export function isOrderStatus(s: string | null): s is OrderStatus {
	return s !== null && (STATUS_FILTERS as string[]).includes(s);
}

/** Badge colour: waiting on the admin stands out, closed orders recede. */
export function statusVariant(s: OrderStatus): BadgeVariant {
	switch (s) {
		case 'PAID':
		case 'CONFIRMED':
			return 'warning';
		case 'PROCESSING':
		case 'SHIPPED':
		case 'DELIVERED':
			return 'secondary';
		case 'COMPLETED':
			return 'success';
		case 'CANCELLED':
			return 'destructive';
		default:
			return 'muted';
	}
}

export function bookingVariant(s: CourierBooking['status']): BadgeVariant {
	switch (s) {
		case 'requested':
			return 'warning';
		case 'delivered':
			return 'success';
		case 'failed':
		case 'returned':
			return 'destructive';
		case 'cancelled':
			return 'muted';
		default:
			return 'secondary';
	}
}

/** "Kaos Polos" or "Kaos Polos +2", for one line in a table. */
export function itemsSummary(o: Pick<AdminOrder, 'items'>, more: (n: number) => string): string {
	const [first, ...rest] = o.items;
	if (!first) return '-';
	const name = first.variant_label
		? `${first.product_name} (${first.variant_label})`
		: first.product_name;
	return rest.length ? `${name} ${more(rest.length)}` : name;
}

export const itemCount = (o: Pick<AdminOrder, 'items'>) =>
	o.items.reduce((n, it) => n + it.quantity, 0);

/** Tracking numbers in the shape couriers use, as the server cleans them. */
export function cleanTracking(s: string): string {
	return s.replace(/\s+/g, '').toUpperCase();
}

export const TRACKING_PATTERN = /^[A-Z0-9\-/.]{1,50}$/;

/** The store's own courier may ship without a tracking number. */
export const needsTracking = (o: Pick<AdminOrder, 'courier_code'>) => o.courier_code !== 'store';

/** What the store can act on first. */
export const REFUND_STATUSES: RefundStatus[] = ['ready', 'waiting_account', 'done'];

export const isRefundStatus = (s: string): s is RefundStatus =>
	(REFUND_STATUSES as string[]).includes(s);

export function refundVariant(s: RefundStatus): BadgeVariant {
	return s === 'ready' ? 'warning' : s === 'done' ? 'success' : 'muted';
}

/** An address on one line. */
export function addressLine(a: {
	address_line: string;
	village: string;
	district: string;
	city: string;
	province: string;
	postal_code: string;
}): string {
	return [a.address_line, a.village, a.district, a.city, a.province, a.postal_code]
		.filter(Boolean)
		.join(', ');
}

/** The steps of a parcel, in the order they happen. */
export const SHIPMENT_STEPS: ShipmentStep[] = [
	'picked_up',
	'in_transit',
	'out_for_delivery',
	'delivery_failed'
];

/** The step most likely to come after the last one reported. */
export function nextShipmentStep(last?: ShipmentStep): ShipmentStep {
	if (!last) return 'picked_up';
	// A short delivery goes straight to the door; a failed one is tried again.
	return 'out_for_delivery';
}
