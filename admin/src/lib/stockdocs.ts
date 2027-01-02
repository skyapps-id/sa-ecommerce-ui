import type {
	AdjustmentReason,
	DocItem,
	Product,
	StockLineInput,
	StockRow
} from '@sa-ecommerce/api';
import { decimalInput, stockName } from './stock';

/** Where a ledger reference opens in the admin; orders go by number. */
export function docHref(type: string, id: string, number: string): string | null {
	switch (type) {
		case 'order':
		case 'order_refund':
		case 'order_payment':
			return `/orders/${encodeURIComponent(number)}`;
		case 'stock_adjustment':
			return `/stock-adjustments/${id}`;
		case 'stock_opname':
			return `/stock-opnames/${id}`;
		case 'stock_transfer':
			return `/stock-transfers/${id}`;
		case 'store_sale':
			return `/store-sales/${id}`;
		case 'store_sale_return':
			// A return is on the page of its sale; the list finds it by number.
			return `/store-sales?search=${encodeURIComponent(number)}`;
		case 'marketplace_order':
		case 'marketplace_settlement':
			return `/marketplace/orders/${id}`;
		case 'marketplace_return':
			// A return is on the page of its order.
			return `/marketplace/orders?search=${encodeURIComponent(number)}`;
		case 'receivable_payment':
			return `/receivables?tab=payments&search=${encodeURIComponent(number)}`;
		case 'purchase':
			return `/purchases/${id}`;
		case 'purchase_return':
			return `/purchase-returns/${id}`;
		case 'supplier_payment':
			return `/payables?tab=payments&focus=${id}`;
		case 'cash_transaction':
			return `/cash-transactions?focus=${id}`;
		case 'clearing_settlement':
			return `/payouts/${id}`;
	}
	return null;
}

/** The documents a reference names: one payment can be for several orders. */
export function docLinks(
	type: string,
	id: string | null,
	number: string
): { number: string; href: string | null }[] {
	const numbers = type === 'order_payment' ? number.split(', ') : [number];
	return numbers.map((n) => ({ number: n, href: id && docHref(type, id, n) }));
}

export interface UnitChoice {
	id: string;
	code: string;
	/** Base units in one. */
	factor: string;
}

/** A document line as edited: quantities and costs are what the admin typed. */
export interface DocLine {
	key: string;
	variantId: string;
	label: string;
	sku: string;
	lotTracked: boolean;
	units: UnitChoice[];
	unitId: string;
	qty: string;
	reason: AdjustmentReason;
	cost: string;
	batchId: string;
	batchCode: string;
	expiry: string;
}

let seq = 0;

/** The units a variant counts in: its base unit first, then the others. */
export function unitsOf(
	product: Product | undefined,
	variantId: string,
	fallbackCode: string
): UnitChoice[] {
	const v = product?.variants.find((x) => x.id === variantId);
	if (!v) return [{ id: '', code: fallbackCode, factor: '1' }];
	return [
		{ id: v.unit_id, code: v.unit_code, factor: '1' },
		...v.units.map((u) => ({ id: u.unit_id, code: u.unit_code, factor: u.factor }))
	];
}

/**
 * Counts one more of a scanned item on the line that already holds it in its
 * base unit, which is what a barcode stands for. False when there is none, or
 * its quantity is not a number.
 */
export function bumpLine(
	lines: { variantId: string; units: UnitChoice[]; unitId: string; qty: string }[],
	variantId: string
): boolean {
	const line = lines.find((l) => l.variantId === variantId && l.unitId === (l.units[0]?.id ?? ''));
	if (!line) return false;
	const qty = line.qty.trim() ? decimalInput(line.qty) : '0';
	if (!qty) return false;
	line.qty = String(Number(qty) + 1);
	return true;
}

export function newLine(
	row: StockRow,
	units: UnitChoice[],
	reason: AdjustmentReason = 'found'
): DocLine {
	return {
		key: `l${++seq}`,
		variantId: row.variant_id,
		label: stockName(row.product_name, row.variant_label),
		sku: row.sku,
		lotTracked: row.lot_tracked,
		units,
		unitId: units[0]?.id ?? '',
		qty: '',
		reason,
		cost: '',
		batchId: '',
		batchCode: '',
		expiry: ''
	};
}

/** A saved line back into the editor. */
export function lineFrom(
	l: {
		variant_id: string;
		unit_id: string;
		batch_id: string | null;
		qty: string;
		reason?: AdjustmentReason;
		unit_cost?: string | null;
		item: DocItem;
	},
	units: UnitChoice[]
): DocLine {
	const qty = l.qty.startsWith('-') ? l.qty.slice(1) : l.qty;
	return {
		key: `l${++seq}`,
		variantId: l.variant_id,
		label: stockName(l.item.product_name, l.item.variant_label),
		sku: l.item.sku,
		lotTracked: l.item.lot_tracked,
		units: units.some((u) => u.id === l.unit_id)
			? units
			: [{ id: l.unit_id, code: l.item.unit_code, factor: '1' }, ...units],
		unitId: l.unit_id,
		qty,
		reason: l.reason ?? 'found',
		cost: l.unit_cost ?? '',
		batchId: l.batch_id ?? '',
		batchCode: '',
		expiry: l.item.expiry_date ?? ''
	};
}

export const ADD_REASONS: AdjustmentReason[] = ['found', 'opening'];
export const REMOVE_REASONS: AdjustmentReason[] = ['damage', 'loss', 'scrap', 'expiry'];

export function adds(reason: AdjustmentReason): boolean {
	return ADD_REASONS.includes(reason);
}

/**
 * The line as the API wants it. Adjustment lines carry a reason and, coming
 * in, a cost and a new batch; transfers only pick an existing batch.
 */
export function toLineInput(l: DocLine, kind: 'adjustment' | 'transfer'): StockLineInput {
	const out: StockLineInput = { variant_id: l.variantId, qty: decimalInput(l.qty) || l.qty.trim() };
	if (l.unitId) out.unit_id = l.unitId;
	if (kind === 'adjustment') {
		out.reason = l.reason;
		const cost = decimalInput(l.cost);
		if (adds(l.reason) && cost) out.unit_cost = cost;
	}
	if (l.lotTracked) {
		if (l.batchId) out.batch_id = l.batchId;
		else if (kind === 'adjustment' && adds(l.reason) && l.batchCode.trim()) {
			out.batch_code = l.batchCode.trim();
			if (l.expiry) out.expiry_date = l.expiry;
		}
	}
	return out;
}

/** Column layouts shared by the item table's header and rows (md and up). */
export const DOC_GRID = {
	adjustment:
		'md:grid md:grid-cols-[minmax(0,1fr)_11rem_6rem_6rem_9rem_2rem] md:items-start md:gap-2',
	transfer: 'md:grid md:grid-cols-[minmax(0,1fr)_7rem_7rem_2rem] md:items-start md:gap-2'
} as const;
