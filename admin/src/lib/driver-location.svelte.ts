import type { PositionInput } from '@sa-ecommerce/api';

export type GpsState = 'off' | 'waiting' | 'on' | 'denied' | 'unavailable' | 'offline';

const SEND_EVERY_MS = 10_000;

/**
 * Shares where the driver is while a trip is on the road (server RFC 0023 §4),
 * and keeps the screen on: a browser stops both when the page is hidden.
 *
 * All that depends on the browser is in this file, so an app built around the
 * page can bring its own background location instead.
 */
export class DriverLocation {
	state = $state<GpsState>('off');
	/** Where this phone is now, [lng, lat]. */
	at = $state.raw<[number, number] | null>(null);
	#send: (p: PositionInput) => Promise<unknown>;
	#watch: number | null = null;
	#timer: ReturnType<typeof setInterval> | undefined;
	#last: PositionInput | null = null;
	#sending = false;
	#lock: WakeLockSentinel | null = null;

	constructor(send: (p: PositionInput) => Promise<unknown>) {
		this.#send = send;
	}

	start() {
		if (this.#watch !== null || this.state === 'unavailable') return;
		if (!('geolocation' in navigator) || !window.isSecureContext) {
			this.state = 'unavailable';
			return;
		}
		this.state = 'waiting';
		this.#watch = navigator.geolocation.watchPosition(
			({ coords }) => {
				const first = !this.#last;
				this.#last = {
					latitude: coords.latitude,
					longitude: coords.longitude,
					accuracy: Math.round(coords.accuracy)
				};
				this.at = [coords.longitude, coords.latitude];
				if (first) void this.#flush();
			},
			(e) => {
				// One lost signal is no reason to say it does not work.
				if (e.code === e.PERMISSION_DENIED) this.state = 'denied';
				else if (!this.#last) this.state = 'unavailable';
			},
			{ enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 }
		);
		this.#timer = setInterval(() => void this.#flush(), SEND_EVERY_MS);
		document.addEventListener('visibilitychange', this.#visible);
		void this.#keepAwake();
	}

	stop() {
		if (this.#watch !== null) navigator.geolocation.clearWatch(this.#watch);
		this.#watch = null;
		clearInterval(this.#timer);
		document.removeEventListener('visibilitychange', this.#visible);
		void this.#lock?.release().catch(() => {});
		this.#lock = null;
		this.#last = null;
		this.at = null;
		this.state = 'off';
	}

	async #flush() {
		if (!this.#last || this.#sending) return;
		this.#sending = true;
		try {
			await this.#send(this.#last);
			if (this.#watch !== null) this.state = 'on';
		} catch {
			if (this.#watch !== null) this.state = 'offline';
		} finally {
			this.#sending = false;
		}
	}

	#visible = () => {
		if (document.hidden) return;
		void this.#keepAwake();
		void this.#flush();
	};

	async #keepAwake() {
		try {
			this.#lock = (await navigator.wakeLock?.request('screen')) ?? null;
		} catch {
			// Not allowed, e.g. to save power: the driver keeps the screen on.
		}
	}
}
