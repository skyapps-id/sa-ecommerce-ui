const dateTime = new Intl.DateTimeFormat('id-ID', {
	dateStyle: 'medium',
	timeStyle: 'short'
});

/** RFC3339 from the API -> "28 Des 2026, 11.54" in the browser's time zone. */
export function formatDateTime(iso: string | undefined): string {
	if (!iso) return '-';
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? '-' : dateTime.format(d);
}

// Money helpers live in the shared API package so both apps stay exact.
export { formatPriceRange, formatRupiah } from '@sa-ecommerce/api';
