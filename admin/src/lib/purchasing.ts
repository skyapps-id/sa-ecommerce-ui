import type {
	DiscountKind,
	PayStatus,
	PaymentType,
	PurchaseInput,
	PurchaseLine,
	PurchaseReturnLine,
	PurchaseStatus,
	StockRow,
	TaxMode
} from '@sa-ecommerce/api';
import { decimalInput, stockName } from './stock';
import type { UnitChoice } from './stockdocs';

// Purchasing (server RFC 0011). Amounts travel as decimal strings.

export const purchaseBadge: Record<PurchaseStatus, 'muted' | 'success' | 'destructive'> = {
	draft: 'muted',
	posted: 'success',
	cancelled: 'destructive',
	voided: 'destructive'
};

export const payBadge: Record<PayStatus, 'success' | 'warning' | 'destructive'> = {
	paid: 'success',
	partial: 'warning',
	unpaid: 'destructive'
};

/** Rupiah typed by the admin, "150.000" or "150000", as a whole-number string; "" when empty or not a number. */
export function moneyInput(s: string): string {
	const v = s.trim().replace(/[.\s]/g, '').replace(/^rp/i, '');
	if (!v) return '';
	return /^\d+$/.test(v) ? String(Number(v)) : '';
}

/** Column layout shared by the purchase item header and rows (md and up). */
export const LINE_GRID =
	'md:grid md:grid-cols-[minmax(0,1fr)_5rem_5rem_6rem_8rem_9.5rem_7rem_2rem] md:items-start md:gap-2';

/** The same for purchase returns. */
export const RETURN_GRID =
	'md:grid md:grid-cols-[minmax(0,1fr)_6rem_6rem_10rem_8rem_2rem] md:items-start md:gap-2';

/** A purchase line as edited. */
export interface PurchaseLineDraft {
	key: string;
	variantId: string;
	productId: string;
	label: string;
	sku: string;
	lotTracked: boolean;
	units: UnitChoice[];
	unitId: string;
	qty: string;
	bonus: string;
	price: string;
	discountKind: DiscountKind;
	discount: string;
	batchCode: string;
	expiry: string;
	/** Last purchase price per base unit from the product master (server RFC 0011). */
	lastCost: string;
	/** The price still follows lastCost × the unit's factor (the admin has not typed one). */
	priceAuto: boolean;
}

let seq = 0;

/** The last purchase price in the line's current unit, or "" when there is none. */
export function lastPriceIn(
	line: Pick<PurchaseLineDraft, 'lastCost' | 'units' | 'unitId'>
): string {
	if (!line.lastCost) return '';
	const factor = Number(line.units.find((u) => u.id === line.unitId)?.factor ?? '1') || 1;
	return String(Math.round(Number(line.lastCost) * factor * 100) / 100);
}

export function newPurchaseLine(
	row: StockRow,
	units: UnitChoice[],
	lastCost: string | null = null
): PurchaseLineDraft {
	const line: PurchaseLineDraft = {
		key: `p${++seq}`,
		variantId: row.variant_id,
		productId: row.product_id,
		label: stockName(row.product_name, row.variant_label),
		sku: row.sku,
		lotTracked: row.lot_tracked,
		units,
		unitId: units[0]?.id ?? '',
		qty: '',
		bonus: '',
		price: '',
		discountKind: 'amount',
		discount: '',
		batchCode: '',
		expiry: '',
		lastCost: lastCost && Number(lastCost) > 0 ? lastCost : '',
		priceAuto: true
	};
	line.price = lastPriceIn(line);
	return line;
}

/** A saved line back into the editor. */
export function purchaseLineFrom(
	l: PurchaseLine,
	units: UnitChoice[],
	lastCost: string | null = null
): PurchaseLineDraft {
	const zero = (v: string) => (Number(v) === 0 ? '' : v);
	return {
		key: `p${++seq}`,
		variantId: l.variant_id,
		productId: l.item.product_id,
		label: stockName(l.item.product_name, l.item.variant_label),
		sku: l.item.sku,
		lotTracked: l.item.lot_tracked,
		units: units.some((u) => u.id === l.unit_id)
			? units
			: [{ id: l.unit_id, code: l.item.unit_code, factor: l.factor }, ...units],
		unitId: l.unit_id,
		qty: l.qty,
		bonus: zero(l.bonus_qty),
		price: zero(l.unit_price),
		discountKind: l.discount_kind,
		discount: zero(l.discount_value),
		batchCode: l.batch_code,
		expiry: l.expiry_date ?? '',
		lastCost: lastCost && Number(lastCost) > 0 ? lastCost : '',
		priceAuto: false
	};
}

export interface PurchaseForm {
	supplierId: string;
	invoiceNo: string;
	warehouseId: string;
	date: string;
	paymentType: PaymentType;
	cashAccountId: string;
	dueDate: string;
	taxMode: TaxMode;
	taxInvoice: string;
	discountKind: DiscountKind;
	discount: string;
	shipping: string;
	notes: string;
	lines: PurchaseLineDraft[];
}

/** The form as the API wants it. Blank optional fields are left out. */
export function toPurchaseInput(f: PurchaseForm): PurchaseInput {
	const out: PurchaseInput = {
		warehouse_id: f.warehouseId,
		business_date: f.date,
		payment_type: f.paymentType,
		tax_mode: f.taxMode,
		discount_kind: f.discountKind,
		notes: f.notes.trim(),
		supplier_invoice_no: f.invoiceNo.trim(),
		lines: f.lines.map((l) => {
			const line: PurchaseInput['lines'][number] = {
				variant_id: l.variantId,
				qty: decimalInput(l.qty) || l.qty.trim(),
				unit_price: decimalInput(l.price) || '0'
			};
			if (l.unitId) line.unit_id = l.unitId;
			const bonus = decimalInput(l.bonus);
			if (bonus) line.bonus_qty = bonus;
			const disc = decimalInput(l.discount);
			if (disc) {
				line.discount_kind = l.discountKind;
				line.discount_value = disc;
			}
			if (l.lotTracked && l.batchCode.trim()) {
				line.batch_code = l.batchCode.trim();
				if (l.expiry) line.expiry_date = l.expiry;
			}
			return line;
		})
	};
	if (f.supplierId) out.supplier_id = f.supplierId;
	if (f.paymentType === 'cash' && f.cashAccountId) out.cash_account_id = f.cashAccountId;
	if (f.paymentType === 'credit' && f.dueDate) out.due_date = f.dueDate;
	const disc = decimalInput(f.discount);
	if (disc) out.discount_value = disc;
	const ship = moneyInput(f.shipping);
	if (ship) out.shipping_amount = ship;
	const taxInvoice = moneyInput(f.taxInvoice);
	if (f.taxMode !== 'none' && taxInvoice) out.tax_invoice_amount = taxInvoice;
	return out;
}

/** Whether the lines are complete enough to price: every line has a quantity and a price. */
export function readyToPrice(lines: PurchaseLineDraft[]): boolean {
	return (
		lines.length > 0 &&
		lines.every((l) => Number(decimalInput(l.qty)) > 0 && decimalInput(l.price) !== '')
	);
}

/** A purchase return line as edited. */
export interface ReturnLineDraft {
	key: string;
	variantId: string;
	productId: string;
	label: string;
	sku: string;
	lotTracked: boolean;
	units: UnitChoice[];
	unitId: string;
	qty: string;
	/** Value per unit; blank lets the server use the purchase price. */
	value: string;
	batchId: string;
}

export function newReturnLine(row: StockRow, units: UnitChoice[]): ReturnLineDraft {
	return {
		key: `r${++seq}`,
		variantId: row.variant_id,
		productId: row.product_id,
		label: stockName(row.product_name, row.variant_label),
		sku: row.sku,
		lotTracked: row.lot_tracked,
		units,
		unitId: units[0]?.id ?? '',
		qty: '',
		value: '',
		batchId: ''
	};
}

export function returnLineFrom(l: PurchaseReturnLine, units: UnitChoice[]): ReturnLineDraft {
	return {
		key: `r${++seq}`,
		variantId: l.variant_id,
		productId: l.item.product_id,
		label: stockName(l.item.product_name, l.item.variant_label),
		sku: l.item.sku,
		lotTracked: l.item.lot_tracked,
		units: units.some((u) => u.id === l.unit_id)
			? units
			: [{ id: l.unit_id, code: l.item.unit_code, factor: l.factor }, ...units],
		unitId: l.unit_id,
		qty: l.qty,
		value: l.unit_value,
		batchId: l.batch_id ?? ''
	};
}

/** Selling price against cost: the margin as a percentage of the price, or null without both. */
export function marginPct(price: string | number, cost: string | number | null): number | null {
	const p = Number(price);
	const c = Number(cost);
	if (cost === null || !(p > 0) || !Number.isFinite(c)) return null;
	return Math.round(((p - c) / p) * 1000) / 10;
}

/** A fresh id for an idempotent payment request. */
export function clientId(): string {
	return (
		globalThis.crypto?.randomUUID?.() ?? `c${Date.now()}${Math.random().toString(36).slice(2)}`
	);
}

/** Quantity × value in rupiah, or null while either is missing. */
export function returnLineAmount(l: ReturnLineDraft): number | null {
	const qty = decimalInput(l.qty);
	const value = decimalInput(l.value);
	if (!qty || !value) return null;
	const amount = Math.round(Number(qty) * Number(value));
	return Number.isFinite(amount) ? amount : null;
}
