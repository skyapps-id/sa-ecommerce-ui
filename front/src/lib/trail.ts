import { metresBetween } from './driver.js';
import { cut } from './map-glide.js';

type Place = [number, number];

/** The way to the door as last seen, and the part of it already driven. */
export interface Trail {
	passed: Place[];
	line: Place[];
}

/** Further than this off the way is a new start, not a detour. */
const LOST = 500;

/** Moves on to a newer way to the same door, which starts where the driver is. */
export function follow(trail: Trail | null, line: Place[]): Trail {
	if (!trail?.line.length || !line.length) return { passed: trail?.passed ?? [], line };
	const at = line[0];
	const c = cut(trail.line, at);
	if (c) return { passed: [...trail.passed, ...c.before], line };
	const last = trail.line[0];
	if (metresBetween(last, at) > LOST) return { passed: [], line };
	return { passed: [...trail.passed, last, at], line };
}

const key = (orderNo: string) => `driver-trail:${orderNo}`;

/** What this tab saw before it was refreshed. */
export function readTrail(orderNo: string): Trail | null {
	try {
		return JSON.parse(sessionStorage.getItem(key(orderNo)) ?? 'null') as Trail | null;
	} catch {
		return null;
	}
}

export function keepTrail(orderNo: string, trail: Trail | null) {
	try {
		if (trail) sessionStorage.setItem(key(orderNo), JSON.stringify(trail));
		else sessionStorage.removeItem(key(orderNo));
	} catch {
		// Storage is full or not allowed: the trail starts again after a refresh.
	}
}
