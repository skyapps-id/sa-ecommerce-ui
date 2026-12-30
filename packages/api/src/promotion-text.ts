import { DEFAULT_LOCALE, type Locale } from './locale';
import { formatRupiah, isPositiveMoney } from './money';
import type { AppliedPromotion, PromotionReason, PublicPromotion } from './types';

/** What the texts need; a promotion as the admin and as a shopper sees it both fit. */
export type PromotionTerms = Pick<
	PublicPromotion,
	| 'reward'
	| 'percent'
	| 'amount'
	| 'max_discount'
	| 'buy_quantity'
	| 'get_quantity'
	| 'min_spend'
	| 'min_quantity'
	| 'scope'
	| 'audience'
	| 'per_customer_limit'
>;

const INTL: Record<Locale, string> = { id: 'id-ID', en: 'en-US' };

interface Texts {
	percentage: (n: string) => string;
	fixed_amount: (rp: string) => string;
	buy_x_get_y: (buy: number, get: number) => string;
	free_shipping: string;
	/** The same rewards in two parts, for a ticket: a small lead and the big value. */
	split: { off: string; discount: string; buy: (n: number) => string; get: (n: number) => string };
	max: (rp: string) => string;
	minSpend: (rp: string) => string;
	minQuantity: (n: number) => string;
	scope: Record<PublicPromotion['scope'], string>;
	audience: Record<PublicPromotion['audience'], string>;
	perCustomer: (n: number) => string;
	/** What a discount line is, by how it came and what it is taken off. */
	line: { voucher: string; shippingVoucher: string; promo: string; shippingPromo: string };
	reason: Record<PromotionReason, string>;
	missingSpend: (rp: string) => string;
	missingQuantity: (n: number) => string;
}

const TEXTS: Record<Locale, Texts> = {
	id: {
		percentage: (n) => `Diskon ${n}%`,
		fixed_amount: (rp) => `Potongan ${rp}`,
		buy_x_get_y: (buy, get) => `Beli ${buy} gratis ${get}`,
		free_shipping: 'Gratis ongkir',
		split: {
			off: 'Potongan',
			discount: 'Diskon',
			buy: (n) => `Beli ${n}`,
			get: (n) => `Gratis ${n}`
		},
		max: (rp) => `Maks. ${rp}`,
		minSpend: (rp) => `Min. belanja ${rp}`,
		minQuantity: (n) => `Min. ${n} barang`,
		scope: { all: '', categories: 'Kategori tertentu', products: 'Produk tertentu' },
		audience: {
			everyone: '',
			members: 'Khusus pelanggan terdaftar',
			new_customers: 'Khusus pesanan pertama',
			tiers: 'Khusus golongan tertentu',
			customers: 'Khusus pelanggan terpilih'
		},
		perCustomer: (n) => `Maks. ${n}x per pelanggan`,
		line: {
			voucher: 'Diskon voucher',
			shippingVoucher: 'Voucher ongkir',
			promo: 'Diskon promo',
			shippingPromo: 'Promo ongkir'
		},
		reason: {
			not_found: 'Kode voucher tidak ditemukan.',
			not_started: 'Voucher ini belum mulai berlaku.',
			ended: 'Voucher ini sudah berakhir.',
			used_up: 'Kuota voucher ini sudah habis.',
			customer_limit: 'Voucher ini sudah pernah dipakai di akun ini.',
			login_required: 'Masuk ke akun untuk memakai voucher ini.',
			not_for_you: 'Voucher ini tidak berlaku untuk akun ini.',
			no_items: 'Tidak ada barang di keranjang yang cocok dengan voucher ini.',
			min_spend: 'Belanja belum cukup untuk voucher ini.',
			min_quantity: 'Jumlah barang belum cukup untuk voucher ini.',
			needs_delivery: 'Dihitung setelah pengiriman dipilih.',
			no_shipping_fee: 'Pengiriman ini sudah tanpa ongkir.',
			one_per_kind: 'Hanya satu voucher belanja dan satu voucher ongkir per pesanan.',
			not_combinable: 'Tidak bisa digabung dengan promo lain.',
			better_promo: 'Promo lain sudah memberi potongan lebih besar.'
		},
		missingSpend: (rp) => `Belanja ${rp} lagi untuk memakai voucher ini.`,
		missingQuantity: (n) => `Tambah ${n} barang lagi untuk memakai voucher ini.`
	},
	en: {
		percentage: (n) => `${n}% off`,
		fixed_amount: (rp) => `${rp} off`,
		buy_x_get_y: (buy, get) => `Buy ${buy} get ${get} free`,
		free_shipping: 'Free shipping',
		split: {
			off: 'Discount',
			discount: 'Discount',
			buy: (n) => `Buy ${n}`,
			get: (n) => `Get ${n} free`
		},
		max: (rp) => `Up to ${rp}`,
		minSpend: (rp) => `Min. spend ${rp}`,
		minQuantity: (n) => `Min. ${n} ${n === 1 ? 'item' : 'items'}`,
		scope: { all: '', categories: 'Selected categories', products: 'Selected products' },
		audience: {
			everyone: '',
			members: 'Registered customers only',
			new_customers: 'First order only',
			tiers: 'Selected tiers only',
			customers: 'Selected customers only'
		},
		perCustomer: (n) => (n === 1 ? 'Once per customer' : `Up to ${n} times per customer`),
		line: {
			voucher: 'Voucher discount',
			shippingVoucher: 'Shipping voucher',
			promo: 'Promo discount',
			shippingPromo: 'Shipping promo'
		},
		reason: {
			not_found: 'Voucher code not found.',
			not_started: 'This voucher has not started yet.',
			ended: 'This voucher has ended.',
			used_up: 'This voucher is fully used.',
			customer_limit: 'You have already used this voucher.',
			login_required: 'Sign in to use this voucher.',
			not_for_you: 'This voucher is not valid for your account.',
			no_items: 'Nothing in your cart matches this voucher.',
			min_spend: 'Your order is below the minimum for this voucher.',
			min_quantity: 'You need more items for this voucher.',
			needs_delivery: 'Counted once you choose a delivery.',
			no_shipping_fee: 'This delivery is already free.',
			one_per_kind: 'One goods voucher and one shipping voucher per order.',
			not_combinable: 'Cannot be combined with another promo.',
			better_promo: 'Another promo already saves you more.'
		},
		missingSpend: (rp) => `Spend ${rp} more to use this voucher.`,
		missingQuantity: (n) => `Add ${n} more ${n === 1 ? 'item' : 'items'} to use this voucher.`
	}
};

const percentText = (p: PromotionTerms, locale: Locale) =>
	new Intl.NumberFormat(INTL[locale], { maximumFractionDigits: 2 }).format(Number(p.percent));

/** "Diskon 10%", "Beli 2 gratis 1", … */
export function promotionReward(p: PromotionTerms, locale: Locale = DEFAULT_LOCALE): string {
	const x = TEXTS[locale];
	switch (p.reward) {
		case 'percentage':
			return x.percentage(percentText(p, locale));
		case 'fixed_amount':
			return x.fixed_amount(formatRupiah(p.amount));
		case 'buy_x_get_y':
			return x.buy_x_get_y(p.buy_quantity, p.get_quantity);
		case 'free_shipping':
			return x.free_shipping;
	}
}

/** The reward for a ticket: "Diskon" above a large "10%". No lead for free shipping. */
export function promotionHeadline(
	p: PromotionTerms,
	locale: Locale = DEFAULT_LOCALE
): { lead: string; value: string } {
	const x = TEXTS[locale];
	switch (p.reward) {
		case 'percentage':
			return { lead: x.split.discount, value: `${percentText(p, locale)}%` };
		case 'fixed_amount':
			return { lead: x.split.off, value: formatRupiah(p.amount) };
		case 'buy_x_get_y':
			return { lead: x.split.buy(p.buy_quantity), value: x.split.get(p.get_quantity) };
		case 'free_shipping':
			return { lead: '', value: x.free_shipping };
	}
}

/** The conditions, one short text each; none when there are no conditions. */
export function promotionTerms(p: PromotionTerms, locale: Locale = DEFAULT_LOCALE): string[] {
	const x = TEXTS[locale];
	return [
		p.max_discount ? x.max(formatRupiah(p.max_discount)) : '',
		isPositiveMoney(p.min_spend) ? x.minSpend(formatRupiah(p.min_spend)) : '',
		p.min_quantity > 1 ? x.minQuantity(p.min_quantity) : '',
		x.scope[p.scope],
		x.audience[p.audience],
		p.per_customer_limit ? x.perCustomer(p.per_customer_limit) : ''
	].filter(Boolean);
}

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/**
 * A discount line in a price breakdown: what kind of discount it is, then which
 * one. A name that only repeats the code is left out.
 */
export function promotionLine(
	p: Pick<AppliedPromotion, 'name' | 'code' | 'shipping_discount'>,
	locale: Locale = DEFAULT_LOCALE
): { label: string; detail: string } {
	const x = TEXTS[locale].line;
	const shipping = isPositiveMoney(p.shipping_discount);
	if (!p.code) return { label: shipping ? x.shippingPromo : x.promo, detail: p.name };
	return {
		label: shipping ? x.shippingVoucher : x.voucher,
		detail: squash(p.name) === squash(p.code) ? p.code : `${p.name} · ${p.code}`
	};
}

/** Why a voucher does not apply, with what is missing when the server says so. */
export function voucherReason(
	v: { reason: PromotionReason; missing_amount?: string; missing_quantity?: number },
	locale: Locale = DEFAULT_LOCALE
): string {
	const x = TEXTS[locale];
	if (v.reason === 'min_spend' && isPositiveMoney(v.missing_amount ?? '')) {
		return x.missingSpend(formatRupiah(v.missing_amount ?? '0'));
	}
	if (v.reason === 'min_quantity' && v.missing_quantity) {
		return x.missingQuantity(v.missing_quantity);
	}
	return x.reason[v.reason] ?? x.reason.not_found;
}
