/**
 * Rupiah amounts travel as decimal strings ("75000") so they never go through
 * float. The server keeps them in shopspring/decimal and sends whole rupiah.
 * Do not Number() a Money; use these helpers, which work on BigInt.
 */
export type Money = string;

const rupiah = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	maximumFractionDigits: 0
});

/** Whole rupiah of a Money; anything that is not a decimal string counts as 0. */
export function toRupiah(value: Money): bigint {
	const m = /^\s*(-?)(\d+)(?:\.\d*)?\s*$/.exec(value);
	return m ? BigInt(m[1] + m[2]) : 0n;
}

/** "150000" -> "Rp 150.000" (non-breaking space after "Rp"). */
export function formatRupiah(value: Money): string {
	return rupiah.format(toRupiah(value));
}

/** "Rp 75.000" or "Rp 75.000 – Rp 85.000" when the amounts differ. */
export function formatPriceRange(min: Money, max: Money): string {
	return compareMoney(min, max) === 0
		? formatRupiah(min)
		: `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

export function compareMoney(a: Money, b: Money): -1 | 0 | 1 {
	const x = toRupiah(a);
	const y = toRupiah(b);
	return x < y ? -1 : x > y ? 1 : 0;
}

export function isPositiveMoney(value: Money): boolean {
	return toRupiah(value) > 0n;
}

/** Lowest and highest of a non-empty list. */
export function moneyRange(values: Money[]): { min: Money; max: Money } {
	let min = values[0];
	let max = values[0];
	for (const v of values) {
		if (compareMoney(v, min) < 0) min = v;
		if (compareMoney(v, max) > 0) max = v;
	}
	return { min, max };
}

/** Discount percentage, rounded down so the badge never overstates it. */
export function discountPercent(price: Money, originalPrice: Money): number {
	const p = toRupiah(price);
	const o = toRupiah(originalPrice);
	if (o <= 0n || p >= o) return 0;
	return Number(((o - p) * 100n) / o);
}

/**
 * What an admin typed ("Rp 75.000", "75000") as a decimal string for the API.
 * "." is a thousands separator and "," the decimal one, as in Indonesian; a
 * decimal part is kept so the server can reject it with a clear message.
 */
export function parseRupiahInput(text: string): Money {
	return text.replace(/rp|\s|\./gi, '').replace(',', '.');
}

/** a - b in whole rupiah. */
export function subtractMoney(a: Money, b: Money): Money {
	return (toRupiah(a) - toRupiah(b)).toString();
}

/** a + b in whole rupiah, e.g. a subtotal plus shipping. */
export function addMoney(a: Money, b: Money): Money {
	return (toRupiah(a) + toRupiah(b)).toString();
}
