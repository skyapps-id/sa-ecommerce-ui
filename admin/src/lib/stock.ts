import type { DocStatus, Locale, StockRow } from '@sa-ecommerce/api';
import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';
import type { StockTarget } from './products';

// Stock quantities and costs travel as decimal strings (server RFC 0010).

const qtyFormats = new Map<Locale, Intl.NumberFormat>();
const costFormats = new Map<Locale, Intl.NumberFormat>();

/** "1.234,5" in Indonesian, up to 3 decimals; blank or invalid shows as "0". */
export function formatQty(value: string | number, locale: Locale = 'id'): string {
	let f = qtyFormats.get(locale);
	if (!f) {
		f = new Intl.NumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 3 });
		qtyFormats.set(locale, f);
	}
	const n = Number(value);
	return f.format(Number.isFinite(n) ? n : 0);
}

/** A signed quantity with a real minus sign: "+5", "−3", "0". */
export function formatSigned(value: string | number, locale: Locale = 'id'): string {
	const n = Number(value);
	if (!Number.isFinite(n) || n === 0) return '0';
	return n > 0 ? `+${formatQty(n, locale)}` : `−${formatQty(-n, locale)}`;
}

/**
 * A cost per unit in rupiah, keeping cents when there are any: "Rp 214.285,71".
 * Rupiah reads the Indonesian way in both languages, like formatRupiah.
 */
export function formatCost(value: string | number, locale: Locale = 'id'): string {
	let f = costFormats.get(locale);
	if (!f) {
		f = new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 2
		});
		costFormats.set(locale, f);
	}
	const n = Number(value);
	return f.format(Number.isFinite(n) ? n : 0);
}

/** A business date "2026-12-29" as "29 Des 2026". */
export function formatDate(value: string | null | undefined, locale: Locale = 'id'): string {
	if (!value) return '-';
	const [y, m, d] = value.split('-').map(Number);
	if (!y || !m || !d) return '-';
	return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
		dateStyle: 'medium',
		timeZone: 'UTC'
	}).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "1–15 Des", with the year when it is not this one. An open side stays empty: "1 Des –". */
export function formatDateRange(
	from: string,
	to: string,
	locale: Locale = 'id',
	today = todayJakarta()
): string {
	if (!from && !to) return '';
	const year = [from, to].some((d) => d && d.slice(0, 4) !== today.slice(0, 4));
	const f = new Intl.DateTimeFormat(INTL_LOCALE[locale], {
		day: 'numeric',
		month: 'short',
		year: year ? 'numeric' : undefined,
		timeZone: 'UTC'
	});
	if (from && to) return f.formatRange(new Date(from), new Date(to));
	return from ? `${f.format(new Date(from))} –` : `– ${f.format(new Date(to))}`;
}

/** Today as a business date in Jakarta: "2026-12-29". */
export function todayJakarta(now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
}

/** "Kemeja Flanel · M" or just the product name for a single variant. */
export function stockName(productName: string, variantLabel: string): string {
	return variantLabel ? `${productName} · ${variantLabel}` : productName;
}

export function stockTargetOf(s: StockRow): StockTarget {
	return {
		id: s.variant_id,
		label: stockName(s.product_name, s.variant_label),
		stockOnHand: Number(s.on_hand),
		stockReserved: Number(s.reserved),
		unitCode: s.unit_code,
		lotTracked: s.lot_tracked
	};
}

/** Where a stock level sits: none left, low (up to the minimum), or fine. */
export function stockLevel(available: string | number, min: string | number): 'out' | 'low' | 'ok' {
	const a = Number(available);
	if (!(a > 0)) return 'out';
	return a <= Number(min) ? 'low' : 'ok';
}

/** Whether an expiry date (YYYY-MM-DD) has passed or falls within `days` of today. */
export function expiryState(
	expiry: string | null,
	today: string,
	days: number
): 'expired' | 'soon' | 'ok' {
	if (!expiry) return 'ok';
	if (expiry < today) return 'expired';
	const limit = new Date(`${today}T00:00:00Z`);
	limit.setUTCDate(limit.getUTCDate() + days);
	return expiry <= limit.toISOString().slice(0, 10) ? 'soon' : 'ok';
}

export const docBadge: Record<DocStatus, 'muted' | 'success' | 'destructive'> = {
	draft: 'muted',
	posted: 'success',
	cancelled: 'destructive'
};

/** A decimal typed by the user, "1,5" or "1.5", as the API wants it; "" when not a number. */
export function decimalInput(s: string): string {
	const v = s.trim().replace(',', '.');
	return /^\d+(\.\d+)?$/.test(v) ? v : '';
}

/** Product barcode format (EAN-8, UPC-A, EAN-13, ITF-14), as the server's pkg/barcode. */
export function isBarcode(s: string): boolean {
	return /^(\d{8}|\d{12,14})$/.test(s);
}

export const nativeSelect =
	'h-9 rounded-md border border-input bg-transparent pr-8 pl-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30';
