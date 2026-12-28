import {
	discountPercent,
	type FlashSale,
	type FlashSaleInput,
	type FlashVariant
} from '@sa-ecommerce/api';
import { fromLocalInput, toLocalInput } from './banners';

/** The server's limits (RFC 0009). */
export const MAX_ITEMS = 100;
export const MAX_QUOTA = 100000;
export const MAX_PER_CUSTOMER = 99;

/** One product row of the session form; numbers stay text while typed. */
export interface ItemRow {
	/** Set for an item the session already has. */
	id?: string;
	variant_id: string;
	product_name: string;
	variant_label: string;
	sku: string;
	image_url: string | null;
	/** Normal price now. */
	price: string;
	available: number;
	/** Sold under this session; 0 for a new row. */
	sold: number;
	/** Saved flash price, to tell a locked price apart from an edit. */
	saved_price?: string;
	for_sale: boolean;
	flash_price: string;
	quota: string;
	/** Empty: no limit. */
	limit: string;
}

export interface FlashSaleForm {
	title: string;
	/** <input type="datetime-local"> values. */
	starts: string;
	ends: string;
	active: boolean;
	items: ItemRow[];
}

/** A new session starts at the next full hour and runs two hours. */
export function emptyForm(now = new Date()): FlashSaleForm {
	const start = new Date(now);
	start.setMinutes(0, 0, 0);
	start.setHours(start.getHours() + 1);
	const end = new Date(start.getTime() + 2 * 3600_000);
	return {
		title: '',
		starts: toLocalInput(start.toISOString()),
		ends: toLocalInput(end.toISOString()),
		active: true,
		items: []
	};
}

export function formFromSale(s: FlashSale): FlashSaleForm {
	return {
		title: s.title,
		starts: toLocalInput(s.starts_at),
		ends: toLocalInput(s.ends_at),
		active: s.is_active,
		items: s.items.map((it) => ({
			id: it.id,
			variant_id: it.variant_id,
			product_name: it.product_name,
			variant_label: it.variant_label,
			sku: it.sku,
			image_url: it.image_url,
			price: it.price,
			available: it.available,
			sold: it.sold,
			saved_price: it.flash_price,
			for_sale: it.for_sale,
			flash_price: it.flash_price,
			quota: String(it.quota),
			limit: it.per_customer_limit === null ? '' : String(it.per_customer_limit)
		}))
	};
}

/**
 * A row for a variant just picked: flash price suggested 20% off (rounded
 * down to Rp 100), quota at most what is in stock.
 */
export function rowFromVariant(v: FlashVariant): ItemRow {
	const price = Number(v.price);
	const suggested = Math.floor((price * 0.8) / 100) * 100;
	return {
		variant_id: v.variant_id,
		product_name: v.product_name,
		variant_label: v.variant_label,
		sku: v.sku,
		image_url: v.image_url,
		price: v.price,
		available: v.available,
		sold: 0,
		for_sale: v.for_sale,
		flash_price: suggested > 0 ? String(suggested) : '',
		quota: String(Math.max(Math.min(v.available, 10), 1)),
		limit: ''
	};
}

/** Keeps the digits of a typed amount: "Rp 49.000" -> "49000". */
export const digits = (s: string) => s.replace(/\D/g, '');

/** Percent off the normal price, or null when the flash price is not cheaper. */
export function discountOf(row: Pick<ItemRow, 'price' | 'flash_price'>): number | null {
	const flash = Number(row.flash_price);
	const price = Number(row.price);
	if (!row.flash_price || !(flash > 0) || !(flash < price)) return null;
	return discountPercent(row.flash_price, row.price);
}

export type FormProblem =
	| 'title'
	| 'schedule'
	| 'scheduleEnded'
	| 'noItems'
	| 'tooMany'
	| 'flashPrice'
	| 'notCheaper'
	| 'quota'
	| 'quotaBelowSold'
	| 'limit';

/**
 * Checks the form as the server would, keyed like the server's field
 * details ("items[0].quota"), so both land on the same input.
 */
export function checkForm(f: FlashSaleForm, now = new Date()): Record<string, FormProblem> {
	const out: Record<string, FormProblem> = {};
	if (!f.title.trim()) out.title = 'title';
	const start = fromLocalInput(f.starts);
	const end = fromLocalInput(f.ends);
	if (!start || !end || new Date(end) <= new Date(start)) out.ends_at = 'schedule';
	else if (new Date(end) <= now) out.ends_at = 'scheduleEnded';
	if (f.items.length === 0) out.items = 'noItems';
	if (f.items.length > MAX_ITEMS) out.items = 'tooMany';
	f.items.forEach((it, i) => {
		const k = `items[${i}].`;
		const flash = Number(it.flash_price);
		if (!it.flash_price || !Number.isInteger(flash) || flash <= 0)
			out[k + 'flash_price'] = 'flashPrice';
		else if (it.flash_price !== it.saved_price && flash >= Number(it.price))
			out[k + 'flash_price'] = 'notCheaper';
		const quota = Number(it.quota);
		if (!Number.isInteger(quota) || quota < 1 || quota > MAX_QUOTA) out[k + 'quota'] = 'quota';
		else if (quota < it.sold) out[k + 'quota'] = 'quotaBelowSold';
		if (it.limit !== '') {
			const limit = Number(it.limit);
			if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PER_CUSTOMER)
				out[k + 'per_customer_limit'] = 'limit';
		}
	});
	return out;
}

export function toInput(f: FlashSaleForm): FlashSaleInput {
	return {
		title: f.title.trim(),
		starts_at: fromLocalInput(f.starts) ?? '',
		ends_at: fromLocalInput(f.ends) ?? '',
		is_active: f.active,
		items: f.items.map((it) => ({
			variant_id: it.variant_id,
			flash_price: it.flash_price,
			quota: Number(it.quota),
			per_customer_limit: it.limit === '' ? null : Number(it.limit)
		}))
	};
}

/** Sold as a whole percent of the quota, for progress bars. */
export function soldPercent(sold: number, quota: number): number {
	if (quota <= 0) return 0;
	return Math.min(Math.floor((sold * 100) / quota), 100);
}
