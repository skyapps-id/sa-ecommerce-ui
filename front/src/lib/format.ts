const rupiah = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	maximumFractionDigits: 0
});

/** 150000 -> "Rp 150.000" (non-breaking space between symbol and amount). */
export function formatRupiah(value: number): string {
	return rupiah.format(Math.round(value));
}

/** Discount percentage, rounded down so the badge never overstates it. */
export function discountPercent(price: number, originalPrice: number): number {
	if (originalPrice <= 0 || price >= originalPrice) return 0;
	return Math.floor(((originalPrice - price) / originalPrice) * 100);
}
