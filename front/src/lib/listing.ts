import type { ProductSort } from '@sa-ecommerce/api';

export const PAGE_SIZE = 24;

export const SORTS: { value: ProductSort; label: string }[] = [
	{ value: 'newest', label: 'Terbaru' },
	{ value: 'price_asc', label: 'Harga terendah' },
	{ value: 'price_desc', label: 'Harga tertinggi' }
];

/** Reads ?page= and ?sort= leniently: bad values fall back to page 1 and newest. */
export function parseListParams(url: { searchParams: URLSearchParams }): {
	page: number;
	sort: ProductSort;
} {
	const n = Number(url.searchParams.get('page'));
	const page = Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1;
	const raw = url.searchParams.get('sort');
	const sort = SORTS.some((s) => s.value === raw) ? (raw as ProductSort) : 'newest';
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
