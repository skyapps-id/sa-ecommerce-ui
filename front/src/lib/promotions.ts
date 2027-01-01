import {
	addMoney,
	isPositiveMoney,
	promotionLine,
	subtractMoney,
	type AppliedPromotion,
	type Locale,
	type Order,
	type PromotionHint,
	type VoucherChoice
} from '@sa-ecommerce/api';

/** The API's limit per order (server RFC 0018). */
export const MAX_CODES = 5;

/** Codes from a form field ("A,B") or a JSON list, cleaned up. */
export function codesOf(value: unknown): string[] {
	const list = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : [];
	const codes = list
		.filter((c): c is string => typeof c === 'string')
		.map((c) => c.trim().toUpperCase())
		.filter((c) => c !== '' && c.length <= 30);
	return [...new Set(codes)].slice(0, MAX_CODES);
}

/** What one promotion takes off, from the goods and the delivery together. */
export const savingOf = (p: Pick<AppliedPromotion, 'discount' | 'shipping_discount'>) =>
	addMoney(p.discount, p.shipping_discount);

/** The delivery fee before promotions; an order keeps it after them. */
export const fullShipping = (o: Pick<Order, 'shipping_cost' | 'promotions'>) =>
	o.promotions.reduce((sum, p) => addMoney(sum, p.shipping_discount), o.shipping_cost);

/** The discounts of an order, one line each; older orders have only a total. */
export function discountRows(
	o: Pick<Order, 'discount' | 'promotions' | 'unique_code'>,
	names: { discount: string; uniqueCode: string },
	locale: Locale
): { label: string; detail: string; amount: string }[] {
	const rows = o.promotions.length
		? o.promotions.map((p) => ({ ...promotionLine(p, locale), amount: savingOf(p) }))
		: [{ label: names.discount, detail: '', amount: subtractMoney(o.discount, o.unique_code) }];
	return [...rows, { label: names.uniqueCode, detail: '', amount: o.unique_code }].filter((r) =>
		isPositiveMoney(r.amount)
	);
}

const storeDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });

/** Days until a promotion's last day on the store's calendar: 0 is today. */
export function daysLeft(endsAt: string, now = new Date()): number {
	const day = (d: Date) => Date.parse(storeDay.format(d));
	return Math.round((day(new Date(endsAt)) - day(now)) / 86_400_000);
}

/** How far the cart is towards a promotion's minimum, 0 to 100. */
export function hintProgress(
	h: Pick<PromotionHint, 'min_spend' | 'missing_amount'>
): number | null {
	const min = Number(h.min_spend);
	const missing = Number(h.missing_amount);
	if (!(min > 0) || !(missing > 0)) return null;
	return Math.min(100, Math.max(0, Math.round(((min - missing) / min) * 100)));
}

type Choice = Pick<VoucherChoice, 'code' | 'reward' | 'reason'>;
/** A shipping voucher can be picked before a delivery is chosen. */
export const canPick = (v: Choice) =>
	!!v.code && (v.reason === '' || v.reason === 'needs_delivery');

/** Picks or drops a voucher; picking one replaces another of its kind. */
export function togglePick(codes: string[], v: Choice, all: Choice[]): string[] {
	const code = v.code ?? '';
	if (codes.includes(code)) return codes.filter((c) => c !== code);
	const shipping = v.reward === 'free_shipping';
	const same = new Set(
		all.filter((x) => (x.reward === 'free_shipping') === shipping).map((x) => x.code)
	);
	return [...codes.filter((c) => !same.has(c)), code];
}
