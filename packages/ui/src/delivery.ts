import type {
	DriverDay,
	OrderAddress,
	StopStatus,
	Trip,
	TripOrder,
	TripStatus,
	TripStop
} from '@sa-ecommerce/api';
import type { BadgeVariant } from './components/ui/badge/badge.svelte';

export const TRIP_STATUSES: TripStatus[] = ['on_road', 'assigned', 'done', 'cancelled'];

export const isTripStatus = (s: string): s is TripStatus => (TRIP_STATUSES as string[]).includes(s);

export function tripVariant(s: TripStatus): BadgeVariant {
	return s === 'assigned'
		? 'warning'
		: s === 'on_road'
			? 'default'
			: s === 'done'
				? 'success'
				: 'muted';
}

export function stopVariant(s: StopStatus): BadgeVariant {
	return s === 'heading'
		? 'default'
		: s === 'delivered'
			? 'success'
			: s === 'failed'
				? 'destructive'
				: 'muted';
}

/** The item at i moved by one place; out of range changes nothing. */
export function move<T>(list: T[], i: number, by: -1 | 1): T[] {
	const j = i + by;
	if (j < 0 || j >= list.length) return list;
	const out = [...list];
	[out[i], out[j]] = [out[j], out[i]];
	return out;
}

export const sumOf = (orders: TripOrder[], key: 'cod_due' | 'total_weight_gram'): number =>
	orders.reduce((n, o) => n + Number(o[key]), 0);

/** What to hand back; negative while too little was received. */
export const changeFor = (due: string, received: string): number =>
	Number(received || '0') - Number(due);

/** Round amounts above what is due that shoppers are likely to hand over, two at most. */
export function likelyCash(due: number): number[] {
	const up = (step: number) => Math.ceil((due + 1) / step) * step;
	return [...new Set([up(10_000), up(50_000), up(100_000)])].slice(0, 2);
}

/** A phone number as wa.me wants it: 0812… is 62812…. */
export function whatsappLink(phone: string, text: string): string {
	const digits = phone.replace(/\D/g, '').replace(/^0/, '62');
	return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Opens the phone's own navigation, to the pin or else the written address. */
export function directionsLink(a: OrderAddress): string {
	const to =
		a.latitude != null && a.longitude != null
			? `${a.latitude},${a.longitude}`
			: [a.address_line, a.village, a.district, a.city, a.postal_code].filter(Boolean).join(', ');
	return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}`;
}

/** Every stop was tried, but not all arrived: the driver ends the trip. */
export const canFinish = (t: Pick<Trip, 'status' | 'stops'>): boolean =>
	t.status === 'on_road' &&
	t.stops.length > 0 &&
	t.stops.every((s) => s.status === 'delivered' || s.status === 'failed');

/** Not visited yet: the one the driver heads to, then the others in their order. */
export const stopsLeft = (stops: TripStop[]): TripStop[] =>
	stops
		.filter((s) => s.status === 'heading' || s.status === 'pending')
		.sort(
			(a, b) => Number(b.status === 'heading') - Number(a.status === 'heading') || a.seq - b.seq
		);

/** Whole percent of the visits that arrived; null without visits. */
export function arrivedRate(days: DriverDay[]): number | null {
	const arrived = days.reduce((n, d) => n + d.delivered, 0);
	const all = days.reduce((n, d) => n + d.delivered + d.failed, 0);
	return all ? Math.round((arrived / all) * 100) : null;
}

/** 850 m, 2,4 km. */
export const distanceText = (metres: number, locale: string): string =>
	metres < 1000
		? `${Math.round(metres / 10) * 10} m`
		: `${new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'id-ID', { maximumFractionDigits: 1 }).format(metres / 1000)} km`;

export const minutesOf = (seconds: number): number => Math.max(1, Math.round(seconds / 60));
