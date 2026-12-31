import type { OrderDriverStatus } from '@sa-ecommerce/api';
import { linear } from 'svelte/easing';
import { prefersReducedMotion, Tween } from 'svelte/motion';
import { follow, keepTrail, readTrail, type Trail } from './trail.js';
import { approachOf, DRIVER_EVERY_MS, isFresh, type Approach } from './driver.js';

/** Follows the driver of an order on its way; asks only while the page is seen. */
export class DriverWatch {
	latest = $state.raw<OrderDriverStatus | null>(null);
	#trail = $state.raw<Trail | null>(null);
	#orderNo = '';
	#now = $state(0);
	#home: () => [number, number] | null;
	/** Metres and seconds left; they run down between two reports. */
	#left = new Tween({ distance: 0, duration: 0 }, { easing: linear });
	stage: Approach = $derived.by(() => approachOf(this.latest, this.#home(), this.#now));

	constructor(home: () => [number, number] | null) {
		this.#home = home;
	}

	/** The minutes can be told: the way is known from where they are now. */
	get timed() {
		const s = this.latest;
		return !!s?.way && !!s.position && isFresh(s.position.updated_at, this.#now);
	}

	/** The road the driver came along. */
	get passed() {
		return this.#trail?.passed ?? [];
	}

	get left() {
		return this.#left.current;
	}

	/** Starts following; the result stops it. */
	follow(orderNo: string): () => void {
		const url = `/api/orders/${encodeURIComponent(orderNo)}/driver`;
		let gone = false;
		this.#orderNo = orderNo;
		this.#trail = readTrail(orderNo);
		const look = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				const r = await fetch(url);
				if (r.ok && !gone) this.#take((await r.json()) as OrderDriverStatus);
			} catch {
				// Offline: the next look tries again.
			}
			// Also when it failed: a position gets old by itself.
			this.#now = Date.now();
		};
		void look();
		const timer = setInterval(look, DRIVER_EVERY_MS);
		document.addEventListener('visibilitychange', look);
		return () => {
			gone = true;
			this.latest = null;
			this.#trail = null;
			clearInterval(timer);
			document.removeEventListener('visibilitychange', look);
		};
	}

	#take(s: OrderDriverStatus) {
		const first = !this.latest?.way;
		this.latest = s;
		this.#now = Date.now();
		if (s.way) this.#trail = follow(this.#trail, s.way.line);
		else if (!s.turn) this.#trail = null;
		keepTrail(this.#orderNo, this.#trail);
		if (!s.way) return;
		void this.#left.set(
			{ distance: s.way.distance, duration: s.way.duration },
			{ duration: first || prefersReducedMotion.current ? 0 : DRIVER_EVERY_MS / 2 }
		);
	}
}
