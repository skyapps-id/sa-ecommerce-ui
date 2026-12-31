import { metres } from './map-glide.js';

type Place = [number, number];

/** The road to the next destination: the first metres of the whole way. */
export interface Leg {
	stopId: string;
	line: Place[];
	distance: number;
}

/** Metres a second: a leg across the city takes a few minutes, not half an hour. */
const SPEED = 25;

/** The place so many metres down a line; its end when the line is shorter. */
export function pointAlong(line: Place[], distance: number): Place {
	let left = Math.max(0, distance);
	for (let i = 1; i < line.length; i++) {
		const [a, b] = [line[i - 1], line[i]];
		const long = Math.hypot(...metres(a, b));
		if (long > left) {
			const k = left / long;
			return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
		}
		left -= long;
	}
	return line[line.length - 1];
}

/**
 * A made-up drive for demos (PUBLIC_DEMO_GPS): along the road to the next
 * destination, where it waits until the driver says the order arrived.
 */
export class DemoDrive {
	#leg: Leg | null = null;
	#since = 0;

	/** Where the driver is at `now` (ms); null until there is a way to drive. */
	at(next: Leg | null, now: number): Place | null {
		// The way is asked again as they drive; the one they are on is kept.
		if (next?.line.length && next.stopId !== this.#leg?.stopId) {
			this.#leg = next;
			this.#since = now;
		}
		if (!this.#leg) return null;
		const driven = ((now - this.#since) / 1000) * SPEED;
		return pointAlong(this.#leg.line, Math.min(driven, this.#leg.distance));
	}
}
