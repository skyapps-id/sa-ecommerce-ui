import type { PositionInput } from '@sa-ecommerce/api';
import { DemoDrive, type Leg } from './demo-drive.js';

export type GpsState = 'off' | 'waiting' | 'on' | 'denied' | 'unavailable' | 'offline';

const SEND_EVERY_MS = 10_000;

/** The way to the next stop, and whether the driver heads there already. */
type Demo = () => { leg: Leg | null; going: boolean };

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
	#demo: Demo | undefined;
	/** Takes the source of places away again; null while not sharing. */
	#unwatch: (() => void) | null = null;
	#timer: ReturnType<typeof setInterval> | undefined;
	#last: PositionInput | null = null;
	#sending = false;
	#lock: WakeLockSentinel | null = null;

	/** `demo` makes up a drive instead of using the GPS. */
	constructor(send: (p: PositionInput) => Promise<unknown>, demo?: Demo) {
		this.#send = send;
		this.#demo = demo;
	}

	start() {
		if (this.#unwatch || this.state === 'unavailable') return;
		if (!this.#demo && (!('geolocation' in navigator) || !window.isSecureContext)) {
			this.state = 'unavailable';
			return;
		}
		this.state = 'waiting';
		this.#unwatch = this.#demo ? this.#pretend(this.#demo) : this.#follow();
		this.#timer = setInterval(() => void this.#flush(), SEND_EVERY_MS);
		document.addEventListener('visibilitychange', this.#visible);
		void this.#keepAwake();
	}

	#moved(lng: number, lat: number, accuracy: number) {
		const first = !this.#last;
		this.#last = { latitude: lat, longitude: lng, accuracy: Math.round(accuracy) };
		this.at = [lng, lat];
		if (first) void this.#flush();
	}

	#pretend(demo: Demo) {
		const drive = new DemoDrive();
		const timer = setInterval(() => {
			const { leg, going } = demo();
			const at = drive.at(leg, performance.now(), going);
			if (at) this.#moved(at[0], at[1], 5);
		}, 1000);
		return () => clearInterval(timer);
	}

	#follow() {
		const watch = navigator.geolocation.watchPosition(
			({ coords }) => this.#moved(coords.longitude, coords.latitude, coords.accuracy),
			(e) => {
				// One lost signal is no reason to say it does not work.
				if (e.code === e.PERMISSION_DENIED) this.state = 'denied';
				else if (!this.#last) this.state = 'unavailable';
			},
			{ enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 }
		);
		return () => navigator.geolocation.clearWatch(watch);
	}

	stop() {
		this.#unwatch?.();
		this.#unwatch = null;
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
			if (this.#unwatch) this.state = 'on';
		} catch {
			if (this.#unwatch) this.state = 'offline';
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
