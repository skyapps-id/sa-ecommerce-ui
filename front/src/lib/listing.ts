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

/** Reads ?page= and ?sort= leniently: bad values fall back to page 1 and the given sort. */
export function parseListParams(
	url: { searchParams: URLSearchParams },
	fallback: ProductSort = 'newest'
): {
	page: number;
	sort: ProductSort;
} {
	const n = Number(url.searchParams.get('page'));
	const page = Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1;
	const raw = url.searchParams.get('sort');
	const sort = SORTS.some((s) => s.value === raw) ? (raw as ProductSort) : fallback;
	return { page, sort };
}

/** Same URL on another page; page 1 drops the parameter so it has one canonical form. */
export function pageHref(url: { pathname: string; search: string }, page: number): string {
	const sp = new URLSearchParams(url.search);
	if (page <= 1) sp.delete('page');
	else sp.set('page', String(page));
	const qs = sp.toString();
	return qs ? `${url.pathname}?${qs}` : url.pathname;
}
