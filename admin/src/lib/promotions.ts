import type {
	Promotion,
	PromotionAction,
	PromotionAudience,
	PromotionInput,
	PromotionKind,
	PromotionReward,
	PromotionScope,
	PromotionState,
	PromotionTarget,
	PromotionTerms
} from '@sa-ecommerce/api';
import type { BadgeVariant } from '#lib/components/ui/badge/badge.svelte';
import { fromLocalInput, toLocalInput } from './banners';
import { digits } from './flashsales';
import { decimalInput } from './stock';

export const KINDS: PromotionKind[] = ['auto', 'voucher'];
export const STATES: PromotionState[] = ['live', 'scheduled', 'draft', 'paused', 'ended'];
export const REWARDS: PromotionReward[] = [
	'percentage',
	'fixed_amount',
	'buy_x_get_y',
	'free_shipping'
];
export const SCOPES: PromotionScope[] = ['all', 'categories', 'products'];
export const AUDIENCES: PromotionAudience[] = [
	'everyone',
	'members',
	'new_customers',
	'tiers',
	'customers'
];

export const stateBadge: Record<PromotionState, BadgeVariant> = {
	live: 'success',
	scheduled: 'secondary',
	draft: 'outline',
	paused: 'warning',
	ended: 'muted'
};

/** The server's limits (RFC 0018). */
export const MAX_CODES = 1000;
const MAX_PIECES = 99;

/** Amounts and numbers stay text while typed. */
export interface PromotionForm {
	kind: PromotionKind;
	name: string;
	description: string;
	nameEn: string;
	descriptionEn: string;
	/** <input type="datetime-local"> values; ends may be empty. */
	starts: string;
	ends: string;
	reward: PromotionReward;
	percent: string;
	amount: string;
	maxDiscount: string;
	buy: string;
	get: string;
	minSpend: string;
	minQuantity: string;
	scope: PromotionScope;
	categories: PromotionTarget[];
	products: PromotionTarget[];
	excluded: PromotionTarget[];
	audience: PromotionAudience;
	tierIds: string[];
	customers: PromotionTarget[];
	usageLimit: string;
	perCustomer: string;
	priority: string;
	combinable: boolean;
	listed: boolean;
	/** Only for a new one. */
	code: string;
}

export function emptyPromotion(now = new Date()): PromotionForm {
	return {
		kind: 'auto',
		name: '',
		description: '',
		nameEn: '',
		descriptionEn: '',
		starts: toLocalInput(now.toISOString()),
		ends: '',
		reward: 'percentage',
		percent: '',
		amount: '',
		maxDiscount: '',
		buy: '2',
		get: '1',
		minSpend: '',
		minQuantity: '',
		scope: 'all',
		categories: [],
		products: [],
		excluded: [],
		audience: 'everyone',
		tierIds: [],
		customers: [],
		usageLimit: '',
		perCustomer: '',
		priority: '0',
		combinable: true,
		// A code is secret unless the admin chooses to show it.
		listed: false,
		code: ''
	};
}

const orEmpty = (n: number | string | null) => (Number(n) > 0 ? String(n) : '');

export function promotionForm(p: Promotion): PromotionForm {
	return {
		...emptyPromotion(),
		kind: p.kind,
		name: p.name,
		description: p.description,
		nameEn: p.translations.en?.name ?? '',
		descriptionEn: p.translations.en?.description ?? '',
		starts: toLocalInput(p.starts_at),
		ends: toLocalInput(p.ends_at),
		reward: p.reward,
		percent: orEmpty(p.percent),
		amount: orEmpty(p.amount),
		maxDiscount: orEmpty(p.max_discount),
		buy: orEmpty(p.buy_quantity) || '2',
		get: orEmpty(p.get_quantity) || '1',
		minSpend: orEmpty(p.min_spend),
		minQuantity: orEmpty(p.min_quantity),
		scope: p.scope,
		categories: p.categories,
		products: p.products,
		excluded: p.excluded,
		audience: p.audience,
		tierIds: p.tier_ids,
		customers: p.customers,
		usageLimit: orEmpty(p.usage_limit),
		perCustomer: orEmpty(p.per_customer_limit),
		priority: String(p.priority),
		combinable: p.is_combinable,
		// Always on for an automatic promotion; it must not carry over to a voucher.
		listed: p.kind === 'voucher' && p.is_listed
	};
}

const ids = (list: PromotionTarget[]) => list.map((x) => x.id);
const limit = (s: string) => (s === '' ? null : Number(s));

/** What to save; fields the choices do not use are left out by the server. */
export function promotionInput(f: PromotionForm, saved?: Promotion): PromotionInput {
	const name = f.nameEn.trim();
	const description = f.descriptionEn.trim();
	return {
		kind: f.kind,
		name: f.name.trim(),
		description: f.description.trim(),
		translations: name || description ? { en: { name, description } } : {},
		// The input has no seconds: an unchanged time keeps what is stored.
		starts_at:
			saved && toLocalInput(saved.starts_at) === f.starts
				? saved.starts_at
				: (fromLocalInput(f.starts) ?? ''),
		ends_at:
			saved && toLocalInput(saved.ends_at) === f.ends ? saved.ends_at : fromLocalInput(f.ends),
		priority: Number(f.priority || 0),
		is_combinable: f.combinable,
		is_listed: f.listed,
		audience: f.audience,
		scope: f.scope,
		reward: f.reward,
		tier_ids: f.tierIds,
		customer_ids: ids(f.customers),
		category_ids: ids(f.categories),
		product_ids: ids(f.products),
		excluded_ids: ids(f.excluded),
		min_spend: f.minSpend || null,
		min_quantity: Number(f.minQuantity || 0),
		percent: f.reward === 'percentage' ? decimalInput(f.percent) || null : null,
		amount: f.reward === 'fixed_amount' ? f.amount || null : null,
		max_discount: f.maxDiscount || null,
		buy_quantity: Number(f.buy || 0),
		get_quantity: Number(f.get || 0),
		usage_limit: limit(f.usageLimit),
		per_customer_limit: limit(f.perCustomer)
	};
}

/** Server field names, which the messages in promotions.problems use too. */
export type PromotionProblem =
	| 'name'
	| 'starts_at'
	| 'ends_at'
	| 'percent'
	| 'amount'
	| 'max_discount'
	| 'buy_quantity'
	| 'get_quantity'
	| 'min_spend'
	| 'min_quantity'
	| 'category_ids'
	| 'product_ids'
	| 'excluded_ids'
	| 'tier_ids'
	| 'customer_ids'
	| 'usage_limit'
	| 'per_customer_limit'
	| 'priority'
	| 'code'
	| 'kind';

const pieces = (s: string) => Number(s) >= 1 && Number(s) <= MAX_PIECES;

/** Checks the form as the server would. */
export function checkPromotion(f: PromotionForm, needsCode = false): PromotionProblem[] {
	const out: PromotionProblem[] = [];
	if (!f.name.trim()) out.push('name');
	const start = fromLocalInput(f.starts);
	const end = fromLocalInput(f.ends);
	if (!start) out.push('starts_at');
	if (start && end && new Date(end) <= new Date(start)) out.push('ends_at');
	const percent = Number(decimalInput(f.percent));
	if (f.reward === 'percentage' && !(percent > 0 && percent <= 100)) out.push('percent');
	if (f.reward === 'fixed_amount' && !(Number(f.amount) > 0)) out.push('amount');
	if (f.reward === 'buy_x_get_y') {
		if (!pieces(f.buy)) out.push('buy_quantity');
		if (!pieces(f.get)) out.push('get_quantity');
	}
	if (f.scope === 'categories' && !f.categories.length) out.push('category_ids');
	if (f.scope === 'products' && !f.products.length) out.push('product_ids');
	if (f.audience === 'tiers' && !f.tierIds.length) out.push('tier_ids');
	if (f.audience === 'customers' && !f.customers.length) out.push('customer_ids');
	if (f.usageLimit !== '' && Number(f.usageLimit) < 1) out.push('usage_limit');
	if (f.perCustomer !== '' && Number(f.perCustomer) < 1) out.push('per_customer_limit');
	if (Number(f.priority || 0) > 1000) out.push('priority');
	if (f.kind === 'voucher') {
		const code = f.code.trim();
		if (code ? !validCode(code) : needsCode) out.push('code');
	}
	return out;
}

export const validCode = (s: string) => /^[A-Za-z0-9-]{3,30}$/.test(s.trim());

/** The form as terms, for the live summary. */
export function formTerms(f: PromotionForm): PromotionTerms {
	return {
		reward: f.reward,
		percent: decimalInput(f.percent) || '0',
		amount: f.amount || '0',
		max_discount:
			(f.reward === 'percentage' || f.reward === 'free_shipping') && f.maxDiscount
				? f.maxDiscount
				: null,
		buy_quantity: Number(f.buy || 0),
		get_quantity: Number(f.get || 0),
		min_spend: f.minSpend || '0',
		min_quantity: Number(f.minQuantity || 0),
		scope: f.scope,
		audience: f.audience,
		per_customer_limit: limit(f.perCustomer)
	};
}

/** What can be done to a promotion now, as the server allows it. */
export function promotionActions(p: Pick<Promotion, 'status' | 'state'>): PromotionAction[] {
	switch (p.status) {
		case 'draft':
			return ['activate'];
		case 'active':
			return p.state === 'ended' ? ['end'] : ['pause', 'end'];
		case 'paused':
			return ['activate', 'end'];
		default:
			return [];
	}
}

const grouped = new Intl.NumberFormat('id-ID');
/** Digits of a typed amount, and the amount with thousand separators for the input. */
export const typedAmount = digits;
export const shownAmount = (s: string) => (s ? grouped.format(Number(s)) : '');
