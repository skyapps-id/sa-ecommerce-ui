import type { Locale } from '@sa-ecommerce/api';
import { INTL_LOCALE } from './i18n/index';

const formats = new Map<Locale, Intl.DateTimeFormat>();

/** RFC3339 from the API -> "28 Des 2026, 11.54" (or "28 Dec 2026, 11:54") in the browser's time zone. */
export function formatDateTime(iso: string | undefined, locale: Locale = 'id'): string {
	if (!iso) return '-';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return '-';
	let f = formats.get(locale);
	if (!f) {
		f = new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: 'medium', timeStyle: 'short' });
		formats.set(locale, f);
	}
	return f.format(d);
}

// Money helpers live in the shared API package so both apps stay exact.
export { formatPriceRange, formatRupiah } from '@sa-ecommerce/api';
