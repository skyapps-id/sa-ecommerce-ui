import type { ProductSort } from '@sa-ecommerce/api';
import type { Messages } from '#lib/i18n/index.js';

export const PAGE_SIZE = 24;

/** Sort options; label picks the text from the current language. */
export const SORTS: { value: ProductSort; label: (m: Messages['listing']) => string }[] = [
	{ value: 'newest', label: (m) => m.newest },
	{ value: 'price_asc', label: (m) => m.priceAsc },
	{ value: 'price_desc', label: (m) => m.priceDesc },
	{ value: 'discount', label: (m) => m.discount }
];

/** Reads ?page=, ?sort= and ?place= leniently: bad values fall back to page 1 and the given sort. */
export function parseListParams(
	url: { searchParams: URLSearchParams },
	fallback: ProductSort = 'newest'
): {
	page: number;
	sort: ProductSort;
	/** A city to find products in; empty for all. */
	place: string;
} {
	const n = Number(url.searchParams.get('page'));
	const page = Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1;
	const raw = url.searchParams.get('sort');
	const sort = SORTS.some((s) => s.value === raw) ? (raw as ProductSort) : fallback;
	const place = (url.searchParams.get('place') ?? '').trim().slice(0, 60);
	return { page, sort, place };
}

/** Same URL on another page; page 1 drops the parameter so it has one canonical form. */
export function pageHref(url: { pathname: string; search: string }, page: number): string {
	const sp = new URLSearchParams(url.search);
	if (page <= 1) sp.delete('page');
	else sp.set('page', String(page));
	const qs = sp.toString();
	return qs ? `${url.pathname}?${qs}` : url.pathname;
}

/** Same list with another sort or place, from its first page; an empty value drops it. */
export function paramHref(
	url: { pathname: string; search: string },
	name: 'sort' | 'place',
	value: string
): string {
	const sp = new URLSearchParams(url.search);
	if (value) sp.set(name, value);
	else sp.delete(name);
	return pageHref({ pathname: url.pathname, search: sp.toString() }, 1);
}
