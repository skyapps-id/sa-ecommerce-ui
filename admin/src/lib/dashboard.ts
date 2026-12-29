import { toRupiah, type Money } from '@sa-ecommerce/api';

/** Change from `before` to `now` in whole percent; null when there is nothing to compare with. */
export function percentChange(now: Money, before: Money): number | null {
	const a = toRupiah(now);
	const b = toRupiah(before);
	if (b <= 0n) return null;
	return Math.round((Number(a - b) * 100) / Number(b));
}

/** A round axis top at or above max, with `steps` equal steps: 652000 → 800000 (4 steps). */
export function niceMax(max: number, steps = 4): number {
	if (max <= 0) return steps * 1000;
	const raw = max / steps;
	const mag = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((s) => s >= raw) ?? 10 * mag;
	return step * steps;
}

/** Axis ticks from 0 to top, `steps` equal steps. */
export const ticks = (top: number, steps = 4): number[] =>
	Array.from({ length: steps + 1 }, (_, i) => (top / steps) * i);

const compact = {
	id: new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }),
	en: new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
};

/** 1400000 → "1,4 jt" (id) or "1.4M" (en), for axis ticks. */
export function compactNumber(n: number, locale: 'id' | 'en'): string {
	return compact[locale].format(n);
}

/** Which day labels to print on an axis of n days so they don't collide: every k-th, ending today. */
export function labelEvery(n: number, width: number, minGap = 56): number {
	const slot = width / Math.max(n, 1);
	return Math.max(1, Math.ceil(minGap / slot));
}
