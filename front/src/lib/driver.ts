import type { OrderDriverStatus } from '@sa-ecommerce/api';

/** How often to ask where the driver is; their phone reports about as often. */
export const DRIVER_EVERY_MS = 10_000;
/** An older position still shows on the map, but says nothing about minutes. */
const FRESH_MS = 2 * 60_000;

/**
 * How near the driver is: here at the door, soon, on the way with the minutes
 * known, or only known to be coming.
 */
export type Approach = 'here' | 'soon' | 'way' | 'coming';

/** Metres between two [lng, lat] places, as the crow flies. */
export function metresBetween(a: [number, number], b: [number, number]): number {
	const rad = Math.PI / 180;
	const x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad);
	const y = (b[1] - a[1]) * rad;
	return Math.hypot(x, y) * 6_371_000;
}

/** Whether a position is new enough to tell the minutes from. */
export const isFresh = (updatedAt: string, now: number): boolean =>
	now - new Date(updatedAt).getTime() <= FRESH_MS;

export function approachOf(
	s: OrderDriverStatus | null,
	home: [number, number] | null,
	now: number
): Approach {
	const p = s?.position;
	if (!s?.driver?.heading || !p || !home) return 'coming';
	if (!isFresh(p.updated_at, now)) return 'coming';
	const straight = metresBetween([p.longitude, p.latitude], home);
	if (straight <= 50) return 'here';
	// A river or a one-way street can make a short distance a long drive.
	if (straight <= 300 && (s.way?.distance ?? 0) <= 800) return 'soon';
	return s.way ? 'way' : 'coming';
}

export const minutesOf = (seconds: number): number => Math.max(1, Math.round(seconds / 60));

/** 850 m, 2,4 km. */
export const distanceText = (metres: number, locale: string): string =>
	metres < 1000
		? `${Math.max(10, Math.round(metres / 10) * 10)} m`
		: `${new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'id-ID', { maximumFractionDigits: 1 }).format(metres / 1000)} km`;
