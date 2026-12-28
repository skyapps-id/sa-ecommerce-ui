/**
 * Countdowns run on the server's clock (server RFC 0009 §6): the offset
 * between the server's time and the device's is taken once, then the device
 * clock only measures how much time passed.
 */
export function clockOffset(serverTime: string | undefined, deviceNow = Date.now()): number {
	const t = serverTime ? Date.parse(serverTime) : NaN;
	return Number.isNaN(t) ? 0 : t - deviceNow;
}

/** Milliseconds left until target on the server's clock; never below 0. */
export function msLeft(target: string, offset: number, deviceNow = Date.now()): number {
	const t = Date.parse(target);
	if (Number.isNaN(t)) return 0;
	return Math.max(t - (deviceNow + offset), 0);
}

export interface Parts {
	hours: number;
	minutes: number;
	seconds: number;
}

/** Whole hours (may pass 24), minutes and seconds in ms, rounded down. */
export function parts(ms: number): Parts {
	const total = Math.floor(Math.max(ms, 0) / 1000);
	return {
		hours: Math.floor(total / 3600),
		minutes: Math.floor((total % 3600) / 60),
		seconds: total % 60
	};
}

export const pad = (n: number) => String(n).padStart(2, '0');

const hourMinute = {
	id: new Intl.DateTimeFormat('id-ID', {
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	}),
	en: new Intl.DateTimeFormat('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	})
};

/** "12.00" (id) or "12:00" (en), store time. */
export function formatHourMinute(iso: string, locale: 'id' | 'en'): string {
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? '' : hourMinute[locale].format(d);
}
