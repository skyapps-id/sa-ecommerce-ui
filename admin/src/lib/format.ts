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

const rupiah = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	maximumFractionDigits: 0
});

/** 150000 -> "Rp 150.000"; prices are whole rupiah. */
export function formatRupiah(value: number): string {
	return rupiah.format(Math.round(value));
}

/** "Rp 75.000" or "Rp 75.000 – Rp 85.000" when variants differ. */
export function formatPriceRange(min: number, max: number): string {
	return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatRupiah(max)}`;
}
