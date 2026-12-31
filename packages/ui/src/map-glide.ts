import type { Marker } from 'maplibre-gl';

const running = new WeakMap<Marker, number>();

/** Further than this between two reports is a lost signal, not a drive. */
const JUMP = 0.01;

/** Metres east and north from one place to another, near enough within a city. */
export const metres = (from: [number, number], to: [number, number]) => [
	(to[0] - from[0]) * 111_320 * Math.cos((from[1] * Math.PI) / 180),
	(to[1] - from[1]) * 111_320
];

/**
 * The direction of a move in degrees clockwise from north, or null when it is so
 * short that it is the GPS trembling.
 */
export function headingOf(
	from: [number, number],
	to: [number, number],
	shortest = 5
): number | null {
	const [east, north] = metres(from, to);
	if (Math.hypot(east, north) < shortest) return null;
	return ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360;
}

/** The direction a road starts in; null when it does not start at this place. */
export function startOf(line: [number, number][], at: [number, number]): number | null {
	if (!line.length || Math.hypot(...metres(at, line[0])) > 100) return null;
	for (const p of line) {
		const way = headingOf(line[0], p, 20);
		if (way != null) return way;
	}
	return null;
}

/**
 * Splits a line at the place nearest to `at`, both parts meeting there. Null when
 * the line passes nowhere near. Looks no further than `reach` metres down the
 * line, as a trip may come back along the same street.
 */
export function cut(
	line: [number, number][],
	at: [number, number],
	reach = Infinity
): { before: [number, number][]; after: [number, number][] } | null {
	let best = 60;
	let found: { i: number; p: [number, number] } | null = null;
	let far = 0;
	for (let i = 1; i < line.length && far <= reach; i++) {
		const [east, north] = metres(line[i - 1], line[i]);
		const [x, y] = metres(line[i - 1], at);
		const long = Math.hypot(east, north);
		const k = long ? Math.min(1, Math.max(0, (x * east + y * north) / long ** 2)) : 0;
		const off = Math.hypot(x - east * k, y - north * k);
		// Past the driver: a road that loops back to them is still ahead.
		if (found && off > best + 30) break;
		if (off < best) {
			best = off;
			const [a, b] = [line[i - 1], line[i]];
			found = { i, p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] };
		}
		far += long;
	}
	if (!found) return null;
	const { i, p } = found;
	return { before: [...line.slice(0, i), p], after: [p, ...line.slice(i)] };
}

/**
 * Moves a marker to its next place over ms instead of jumping there, so the
 * driver seems to drive on between two reports. Stops when it is moved again.
 */
export function glide(marker: Marker, to: [number, number], ms: number) {
	cancelAnimationFrame(running.get(marker) ?? 0);
	const from = marker.getLngLat();
	const dx = to[0] - from.lng;
	const dy = to[1] - from.lat;
	if (
		Math.max(Math.abs(dx), Math.abs(dy)) > JUMP ||
		matchMedia('(prefers-reduced-motion: reduce)').matches
	) {
		marker.setLngLat(to);
		return;
	}
	const start = performance.now();
	const step = (now: number) => {
		const k = Math.min(1, Math.max(0, now - start) / ms);
		marker.setLngLat([from.lng + dx * k, from.lat + dy * k]);
		if (k < 1) running.set(marker, requestAnimationFrame(step));
	};
	running.set(marker, requestAnimationFrame(step));
}

/** Ends the movement of a marker that is taken off the map. */
export const halt = (marker: Marker | null) => {
	if (marker) cancelAnimationFrame(running.get(marker) ?? 0);
};
