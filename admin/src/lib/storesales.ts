import type {
	CashAccount,
	DiscountKind,
	MoneyMethod,
	StoreItem,
	StorePayment,
	StoreSaleInput,
	StoreSaleLine,
	StoreSale,
	StoreSaleStatus
} from '@sa-ecommerce/api';
import { moneyInput } from './purchasing';
import { decimalInput, stockName } from './stock';
import type { UnitChoice } from './stockdocs';

// Sales in a store (server RFC 0029). Amounts travel as decimal strings.

export const storeSaleBadge: Record<StoreSaleStatus, 'muted' | 'success' | 'destructive'> = {
	draft: 'muted',
	posted: 'success',
	cancelled: 'destructive',
	voided: 'destructive'
};

/** A posted sale is paid, unless the buyer still owes some of it. */
export const isOwing = (s: Pick<StoreSale, 'status' | 'owed_amount'>): boolean =>
	s.status === 'posted' && Number(s.owed_amount) > 0;

export const MONEY_METHODS: MoneyMethod[] = ['cash', 'transfer', 'qris'];
export const STORE_PAYMENTS: StorePayment[] = [...MONEY_METHODS, 'credit'];

/** Days until a credit sale is due, unless another date is picked. */
export const CREDIT_DAYS = 30;

/** Column layout shared by the item header and rows (md and up). */
export const SALE_GRID =
	'md:grid md:grid-cols-[minmax(0,1fr)_5rem_6rem_8rem_9.5rem_7rem_2rem] md:items-start md:gap-2';

/** A line as edited. */
export interface SaleLineDraft {
	key: string;
	variantId: string;
	label: string;
	sku: string;
	units: UnitChoice[];
	unitId: string;
	qty: string;
	price: string;
	/** The product's price per base unit; "" when it is not known. */
	basePrice: string;
	/** The price still follows basePrice × the unit's factor. */
	priceAuto: boolean;
	discountKind: DiscountKind;
	discount: string;
	/** Base units free to sell; null while not known. */
	available: number | null;
}

export interface SaleForm {
	warehouseId: string;
	date: string;
	/** Needed on credit; fills the name and phone. */
	customerId: string;
	buyerName: string;
	buyerPhone: string;
	method: StorePayment;
	accountId: string;
	/** Of a sale on credit. */
	dueDate: string;
	down: string;
	discountKind: DiscountKind;
	discount: string;
	notes: string;
	lines: SaleLineDraft[];
}

let seq = 0;

const factorOf = (l: Pick<SaleLineDraft, 'units' | 'unitId'>) =>
	Number(l.units.find((u) => u.id === l.unitId)?.factor ?? '1') || 1;

/** The product's price in the line's unit, or "". */
export const normalPrice = (l: Pick<SaleLineDraft, 'basePrice' | 'units' | 'unitId'>): string =>
	l.basePrice ? String(Math.round(Number(l.basePrice) * factorOf(l))) : '';

const unitsOfItem = (item: StoreItem): UnitChoice[] =>
	item.units.map((u) => ({ id: u.id, code: u.code, factor: u.factor }));

/** One piece of an item at its price. */
export function newSaleLine(item: StoreItem): SaleLineDraft {
	const units = unitsOfItem(item);
	const line: SaleLineDraft = {
		key: `s${++seq}`,
		variantId: item.variant_id,
		label: stockName(item.product_name, item.variant_label),
		sku: item.sku,
		units,
		unitId: units[0]?.id ?? '',
		qty: '1',
		price: '',
		basePrice: String(Number(item.price)),
		priceAuto: true,
		discountKind: 'amount',
		discount: '',
		available: Number(item.available)
	};
	line.price = normalPrice(line);
	return line;
}

/** "75000.00" -> "75000"; zero is left blank. */
const typed = (v: string) => (Number(v) ? String(Number(v)) : '');

/** A saved line back into the editor; `stocked` adds its stock and units. */
export function saleLineFrom(l: StoreSaleLine): SaleLineDraft {
	return {
		key: `s${++seq}`,
		variantId: l.variant_id,
		label: stockName(l.item.product_name, l.item.variant_label),
		sku: l.item.sku,
		units: [{ id: l.unit_id, code: l.item.unit_code, factor: l.factor }],
		unitId: l.unit_id,
		qty: String(Number(l.qty)),
		price: String(Number(l.unit_price)),
		basePrice: '',
		priceAuto: false,
		discountKind: l.discount_kind,
		discount: typed(l.discount_value),
		available: null
	};
}

/** Brings a line up to date with what the warehouse has; no `item` when it is not found there. */
export function stocked(l: SaleLineDraft, item?: StoreItem): void {
	l.available = item ? Number(item.available) : null;
	if (!item) return;
	const units = unitsOfItem(item);
	const current = l.units.find((u) => u.id === l.unitId);
	l.units = !current || units.some((u) => u.id === current.id) ? units : [...units, current];
	l.basePrice = String(Number(item.price));
}

const discountOf = (kind: DiscountKind, v: string) =>
	kind === 'amount' ? moneyInput(v) : decimalInput(v);

/** The form as the API wants it. Blank optional fields are left out. */
export function toSaleInput(f: SaleForm, cash = ''): StoreSaleInput {
	const out: StoreSaleInput = {
		warehouse_id: f.warehouseId,
		business_date: f.date,
		buyer_name: f.buyerName.trim(),
		buyer_phone: f.buyerPhone.trim(),
		payment_method: f.method,
		cash_account_id: f.accountId,
		notes: f.notes.trim(),
		discount_kind: f.discountKind,
		lines: f.lines.map((l) => {
			const line: StoreSaleInput['lines'][number] = {
				variant_id: l.variantId,
				qty: decimalInput(l.qty) || l.qty.trim(),
				unit_price: moneyInput(l.price) || l.price.trim()
			};
			if (l.unitId) line.unit_id = l.unitId;
			if (l.discount.trim()) {
				line.discount_kind = l.discountKind;
				line.discount_value = discountOf(l.discountKind, l.discount) || l.discount.trim();
			}
			return line;
		})
	};
	if (f.customerId) out.customer_id = f.customerId;
	if (f.method === 'credit') {
		out.due_date = f.dueDate;
		if (f.down.trim()) out.down_amount = moneyInput(f.down) || f.down.trim();
		if (!Number(out.down_amount ?? 0)) delete out.cash_account_id;
	}
	if (f.discount.trim()) {
		out.discount_value = discountOf(f.discountKind, f.discount) || f.discount.trim();
	}
	const received = moneyInput(cash);
	if (f.method === 'cash' && received) out.received_amount = received;
	return out;
}

/** The same sale as if paid now: its total does not depend on the terms still being filled in. */
export const toPricing = (f: SaleForm, accounts: CashAccount[]): StoreSaleInput =>
	toSaleInput(
		f.method === 'credit'
			? {
					...f,
					method: accounts.find((a) => a.id === f.accountId)?.type === 'cash' ? 'cash' : 'transfer'
				}
			: f
	);

/** A customer and a due date that fit, and a down payment below the total. */
export function creditReady(f: SaleForm, total: number): boolean {
	const down = f.down.trim() ? moneyInput(f.down) : '0';
	return (
		!!f.customerId &&
		!!f.dueDate &&
		f.dueDate >= f.date &&
		down !== '' &&
		(Number(down) === 0 || Number(down) < total)
	);
}

/** Every line has a quantity and a price. */
export const readyToSell = (lines: SaleLineDraft[]): boolean =>
	lines.length > 0 &&
	lines.every((l) => Number(decimalInput(l.qty)) > 0 && moneyInput(l.price) !== '');

/** A line's value while the server has not priced it yet. */
export function roughAmount(l: SaleLineDraft): number {
	const gross = Math.round((Number(decimalInput(l.qty)) || 0) * (Number(moneyInput(l.price)) || 0));
	const d = Number(discountOf(l.discountKind, l.discount)) || 0;
	return Math.max(0, gross - (l.discountKind === 'percent' ? Math.round((gross * d) / 100) : d));
}

/** Variants of which the lines together ask more than there is. */
export function shortVariants(lines: SaleLineDraft[]): Set<string> {
	const asked = new Map<string, number>();
	for (const l of lines) {
		const qty = (Number(decimalInput(l.qty)) || 0) * factorOf(l);
		asked.set(l.variantId, (asked.get(l.variantId) ?? 0) + qty);
	}
	return new Set(
		lines
			.filter((l) => l.available !== null && (asked.get(l.variantId) ?? 0) > l.available + 1e-6)
			.map((l) => l.variantId)
	);
}

/** Accounts the money may go to: notes to a till, the rest to a bank or e-wallet,
 * a down payment to any of them (RFC 0029). */
export function accountsFor(
	method: StorePayment,
	accounts: CashAccount[],
	branchId: string
): CashAccount[] {
	const own = accounts.filter(
		(a) =>
			a.is_active &&
			(!a.branch_id || a.branch_id === branchId) &&
			(method === 'credit' || (a.type === 'cash') === (method === 'cash'))
	);
	// The branch's own first, its system till before petty cash.
	const rank = (a: CashAccount) =>
		(a.branch_id ? 0 : 2) + (a.is_system ? 0 : 1) + (a.type === 'cash' ? 0 : 0.5);
	return own.sort((a, b) => rank(a) - rank(b));
}

/** What bringing back `qty` of a line pays, as the server works it out. */
export function refundOf(l: StoreSaleLine, qty: number): number {
	const left = Number(l.line_amount) - Number(l.returned_amount);
	if (qty <= 0) return 0;
	if (Number(l.returned_qty) + qty >= Number(l.qty)) return left;
	return Math.min(left, Math.round((Number(l.line_amount) * qty) / Number(l.qty)));
}
