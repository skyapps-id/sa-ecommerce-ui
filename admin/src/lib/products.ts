import {
	parseRupiahInput,
	SHOPS,
	type CostMethod,
	type Product,
	type ProductInput,
	type ProductStatus,
	type ShopCode
} from '@sa-ecommerce/api';
import type { Messages } from './i18n/index';
import { productSpecInput, specRows, type SpecRow } from './specs';
import { decimalInput } from './stock';

/** At most 3 options per product (server RFC 0004 §1). */
export const MAX_OPTIONS = 3;

export interface OptionField {
	name: string;
	/** English name of the option; empty shows the Indonesian name in /en. */
	nameEn: string;
	/** Comma-separated values as typed: "S, M, L". */
	values: string;
}

/** One editable row of the variant table. Numbers stay strings while typing. */
export interface VariantRow {
	/** Set for variants that exist on the server. */
	id?: string;
	options: Record<string, string>;
	sku: string;
	/** Manufacturer's barcode; optional. */
	barcode: string;
	price: string;
	compareAtPrice: string;
	weightGram: string;
	/** Only for new variants; existing stock changes through adjustments. */
	initialStock: string;
	/** Cost per base unit of the initial stock; empty means 0. */
	initialCost: string;
	/** Base unit; empty for a new variant means PCS. */
	unitId: string;
	/** Other units this variant is counted in, e.g. a box of 12. */
	units: { unitId: string; factor: string }[];
	isActive: boolean;
	stockOnHand?: number;
	stockReserved?: number;
	/** Net purchase price per base unit from the latest purchase (server RFC 0011). */
	lastCost?: string | null;
}

/** English content of the product (server RFC 0005); empty fields fall back to Indonesian. */
export interface EnglishFields {
	name: string;
	slug: string;
	description: string;
}

/** Where the product can be bought: here, in the online shops it links to, or both. */
export type SoldOn = 'website' | 'both' | 'shops';
export const SOLD_ON: SoldOn[] = ['website', 'both', 'shops'];

export function soldOn(shopOnly: boolean, hasLink: boolean): SoldOn {
	if (shopOnly) return 'shops';
	return hasLink ? 'both' : 'website';
}

export interface ProductForm {
	name: string;
	slug: string;
	description: string;
	en: EnglishFields;
	categoryId: string;
	status: ProductStatus;
	options: OptionField[];
	variants: VariantRow[];
	images: { url: string; alt: string }[];
	specs: SpecRow[];
	soldOn: SoldOn;
	/** Links to other online shops; empty means none. */
	shopLinks: Record<ShopCode, string>;
	costMethod: CostMethod;
	lotTracked: boolean;
	/** Empty uses the store default. */
	minStock: string;
	/** Stock has moved: cost method, batch tracking and units are locked. */
	hasMovements: boolean;
}

/** "S, M,, s " -> ["S", "M"]: trimmed, empty and case-insensitive duplicates dropped. */
export function parseValues(text: string): string[] {
	const seen = new Set<string>();
	const out: string[] = [];
	for (const raw of text.split(',')) {
		const v = raw.trim();
		if (v && !seen.has(v.toLowerCase())) {
			seen.add(v.toLowerCase());
			out.push(v);
		}
	}
	return out;
}

/** Options that have a name and at least one value, in order. */
export function usableOptions(
	options: OptionField[]
): { name: string; nameEn: string; values: string[] }[] {
	return options
		.map((o) => ({ name: o.name.trim(), nameEn: o.nameEn.trim(), values: parseValues(o.values) }))
		.filter((o) => o.name && o.values.length > 0);
}

/** Every combination of option values; one empty combination without options. */
export function combinations(
	options: { name: string; values: string[] }[]
): Record<string, string>[] {
	return options.reduce<Record<string, string>[]>(
		(acc, opt) => acc.flatMap((combo) => opt.values.map((v) => ({ ...combo, [opt.name]: v }))),
		[{}]
	);
}

/** Key equal for equal option sets, ignoring value case. */
export function optionKey(options: Record<string, string>): string {
	return Object.keys(options)
		.sort()
		.map((k) => `${k}\u0000${options[k].toLowerCase()}`)
		.join('\u0001');
}

/** "KAOS" + {Ukuran: "M", Warna: "Hitam"} -> "KAOS-M-HITAM". */
export function suggestSku(base: string, options: Record<string, string>, names: string[]): string {
	const part = (s: string) =>
		s
			.toUpperCase()
			.replace(/[^A-Z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
	return [part(base), ...names.map((n) => part(options[n] ?? ''))].filter(Boolean).join('-');
}

/**
 * Rebuilds the variant rows for the current options. Rows whose option set
 * still exists keep everything typed into them (and their server id); new
 * combinations copy price and weight from the first row.
 */
export function syncVariants(
	options: OptionField[],
	rows: VariantRow[],
	skuBase: string
): VariantRow[] {
	const usable = usableOptions(options);
	const names = usable.map((o) => o.name);
	const byKey = new Map(rows.map((r) => [optionKey(r.options), r]));
	const template = rows[0];

	return combinations(usable).map((combo) => {
		const found = byKey.get(optionKey(combo));
		if (found) return { ...found, options: combo };
		// A product without options keeps its single row whatever it was keyed by.
		if (names.length === 0 && template) return { ...template, options: {} };
		return {
			options: combo,
			sku: suggestSku(skuBase, combo, names),
			barcode: '',
			price: template?.price ?? '',
			compareAtPrice: '',
			weightGram: template?.weightGram ?? '',
			initialStock: '0',
			initialCost: template?.id ? '' : (template?.initialCost ?? ''),
			unitId: template?.unitId ?? '',
			units: template?.units.map((u) => ({ ...u })) ?? [],
			isActive: true
		};
	});
}

const noShopLinks = () =>
	Object.fromEntries(SHOPS.map((s) => [s.code, ''])) as Record<ShopCode, string>;

export function emptyForm(): ProductForm {
	return {
		name: '',
		slug: '',
		description: '',
		en: { name: '', slug: '', description: '' },
		categoryId: '',
		status: 'draft',
		options: [],
		variants: [
			{
				options: {},
				sku: '',
				barcode: '',
				price: '',
				compareAtPrice: '',
				weightGram: '',
				initialStock: '0',
				initialCost: '',
				unitId: '',
				units: [],
				isActive: true
			}
		],
		images: [],
		specs: [],
		soldOn: 'website',
		shopLinks: noShopLinks(),
		costMethod: 'average',
		lotTracked: false,
		minStock: '',
		hasMovements: false
	};
}

export function formFromProduct(p: Product): ProductForm {
	const en = p.translations.en;
	return {
		name: p.name,
		slug: p.slug,
		description: p.description,
		en: { name: en?.name ?? '', slug: en?.slug ?? '', description: en?.description ?? '' },
		categoryId: p.category_id,
		status: p.status,
		options: p.option_names.map((name, i) => ({
			name,
			nameEn: en?.option_names[i] ?? '',
			values: [...new Set(p.variants.map((v) => v.options[name]).filter(Boolean))].join(', ')
		})),
		variants: p.variants.map((v) => ({
			id: v.id,
			options: { ...v.options },
			sku: v.sku,
			barcode: v.barcode,
			price: v.price,
			compareAtPrice: v.compare_at_price ?? '',
			weightGram: String(v.weight_gram),
			initialStock: '0',
			initialCost: '',
			unitId: v.unit_id,
			units: v.units.map((u) => ({ unitId: u.unit_id, factor: u.factor })),
			isActive: v.is_active,
			stockOnHand: v.stock_on_hand,
			stockReserved: v.stock_reserved,
			lastCost: v.last_purchase_cost
		})),
		images: p.images.map((i) => ({ url: i.url, alt: i.alt })),
		specs: specRows(p.specs),
		soldOn: soldOn(p.shop_only, Object.keys(p.shop_links).length > 0),
		shopLinks: { ...noShopLinks(), ...p.shop_links },
		costMethod: p.cost_method,
		lotTracked: p.is_lot_tracked,
		minStock: p.min_stock_qty ?? '',
		hasMovements: p.has_movements
	};
}

/** Grams or stock typed by the user; blank or invalid becomes 0 for the server to reject. */
function toInt(s: string): number {
	const n = Number(s.replace(/[.\s]/g, ''));
	return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function toProductInput(f: ProductForm): ProductInput {
	const options = usableOptions(f.options);
	const optionNamesEn = options.map((o) => o.nameEn);
	return {
		category_id: f.categoryId,
		name: f.name.trim(),
		slug: f.slug.trim() || undefined,
		description: f.description,
		status: f.status,
		option_names: options.map((o) => o.name),
		// Sent whole every time: an emptied field removes the translation.
		translations: {
			en: {
				name: f.en.name.trim(),
				slug: f.en.slug.trim(),
				description: f.en.description,
				option_names: optionNamesEn.some(Boolean) ? optionNamesEn : []
			}
		},
		variants: f.variants.map((v) => ({
			id: v.id,
			sku: v.sku.trim(),
			barcode: v.barcode.trim(),
			options: v.options,
			price: parseRupiahInput(v.price),
			compare_at_price: v.compareAtPrice.trim() ? parseRupiahInput(v.compareAtPrice) : null,
			weight_gram: toInt(v.weightGram),
			is_active: v.isActive,
			initial_stock: v.id ? 0 : toInt(v.initialStock),
			initial_cost: !v.id && v.initialCost.trim() ? parseRupiahInput(v.initialCost) : undefined,
			unit_id: v.unitId || undefined,
			units: v.units
				.filter((u) => u.unitId)
				.map((u) => ({ unit_id: u.unitId, factor: decimalInput(u.factor) || u.factor.trim() }))
		})),
		images: f.images.map((i) => ({ url: i.url, alt: i.alt.trim() })),
		specs: productSpecInput(f.specs),
		shop_links: f.soldOn === 'website' ? {} : f.shopLinks,
		shop_only: f.soldOn === 'shops',
		cost_method: f.costMethod,
		is_lot_tracked: f.lotTracked,
		min_stock_qty: decimalInput(f.minStock) || null
	};
}

/** A variant whose stock a dialog adjusts or shows (online warehouse, base unit). */
export interface StockTarget {
	id: string;
	label: string;
	stockOnHand: number;
	stockReserved: number;
	unitCode?: string;
	lotTracked?: boolean;
}

/**
 * Text for a server field error in the admin's language. Keys are server paths
 * such as "variants[2].price" or "translations.en.name"; the server's English
 * reason is only used to tell a conflict ("taken") from a validation failure.
 */
export function fieldText(key: string, reason: string, m: Messages['fields']): string {
	const field = key.replace(/^.*\./, '').replace(/\[\d+\]$/, '');
	if (key.startsWith('specs[')) {
		if (field === 'is_highlight') return m.spec_highlight;
		return field === 'name' ? m.spec_name : m.spec_value;
	}
	if (key.startsWith('shop_links')) return m.shop_link;
	if (reason === 'taken') {
		if (field === 'barcode') return m.barcodeTaken;
		return field === 'sku' ? m.skuTaken : m.productTaken;
	}
	const text = m[field as keyof Messages['fields']];
	return text ?? m.fallback;
}
