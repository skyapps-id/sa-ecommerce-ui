import type { Banner } from '@sa-ecommerce/api';

/** The storefront shows at most this many live banners (server MaxLive). */
export const MAX_LIVE = 10;

export type BannerState = 'live' | 'scheduled' | 'ended' | 'inactive';

/**
 * Where a banner stands now. is_live comes from the server's clock; the
 * schedule only tells a banner that is not live yet from one that is over.
 */
export function bannerState(
	b: Pick<Banner, 'is_active' | 'is_live' | 'starts_at'>,
	now = new Date()
): BannerState {
	if (!b.is_active) return 'inactive';
	if (b.is_live) return 'live';
	if (b.starts_at && new Date(b.starts_at) > now) return 'scheduled';
	return 'ended';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** RFC 3339 -> the value of an <input type="datetime-local">, in local time. */
export function toLocalInput(iso: string | null | undefined): string {
	if (!iso) return '';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return '';
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** An <input type="datetime-local"> value, read as local time -> RFC 3339, or null when empty. */
export function fromLocalInput(value: string): string | null {
	if (!value) return null;
	const d = new Date(value);
	return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ids with the one at index i moved by one place; unchanged at the ends. */
export function moved(ids: string[], i: number, by: -1 | 1): string[] {
	const j = i + by;
	if (i < 0 || i >= ids.length || j < 0 || j >= ids.length) return ids;
	const next = [...ids];
	[next[i], next[j]] = [next[j], next[i]];
	return next;
}
