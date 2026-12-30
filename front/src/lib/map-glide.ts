import type { Marker } from 'maplibre-gl';

const running = new WeakMap<Marker, number>();

/** Further than this between two reports is a lost signal, not a drive. */
const JUMP = 0.01;

/** Degrees east or west, some 5 m: less is the GPS trembling, not a turn. */
export const TURNS = 0.00005;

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
