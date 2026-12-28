import {
	parseRupiahInput,
	type Product,
	type ProductInput,
	type ProductStatus
} from '@sa-ecommerce/api';

/** At most 3 options per product (server RFC 0004 §1). */
export const MAX_OPTIONS = 3;

export interface OptionField {
	name: string;
	/** Comma-separated values as typed: "S, M, L". */
	values: string;
}

/** One editable row of the variant table. Numbers stay strings while typing. */
export interface VariantRow {
	/** Set for variants that exist on the server. */
	id?: string;
	options: Record<string, string>;
	sku: string;
	price: string;
	compareAtPrice: string;
	weightGram: string;
	/** Only for new variants; existing stock changes through adjustments. */
	initialStock: string;
	isActive: boolean;
	stockOnHand?: number;
	stockReserved?: number;
}

export interface ProductForm {
	name: string;
	slug: string;
	description: string;
	categoryId: string;
	status: ProductStatus;
	options: OptionField[];
	variants: VariantRow[];
	images: { url: string; alt: string }[];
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
export function usableOptions(options: OptionField[]): { name: string; values: string[] }[] {
	return options
		.map((o) => ({ name: o.name.trim(), values: parseValues(o.values) }))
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
			price: template?.price ?? '',
			compareAtPrice: '',
			weightGram: template?.weightGram ?? '',
			initialStock: '0',
			isActive: true
		};
	});
}

export function emptyForm(): ProductForm {
	return {
		name: '',
		slug: '',
		description: '',
		categoryId: '',
		status: 'draft',
		options: [],
		variants: [
			{
				options: {},
				sku: '',
				price: '',
				compareAtPrice: '',
				weightGram: '',
				initialStock: '0',
				isActive: true
			}
		],
		images: []
	};
}

export function formFromProduct(p: Product): ProductForm {
	return {
		name: p.name,
		slug: p.slug,
		description: p.description,
		categoryId: p.category_id,
		status: p.status,
		options: p.option_names.map((name) => ({
			name,
			values: [...new Set(p.variants.map((v) => v.options[name]).filter(Boolean))].join(', ')
		})),
		variants: p.variants.map((v) => ({
			id: v.id,
			options: { ...v.options },
			sku: v.sku,
			price: v.price,
			compareAtPrice: v.compare_at_price ?? '',
			weightGram: String(v.weight_gram),
			initialStock: '0',
			isActive: v.is_active,
			stockOnHand: v.stock_on_hand,
			stockReserved: v.stock_reserved
		})),
		images: p.images.map((i) => ({ url: i.url, alt: i.alt }))
	};
}

/** Grams or stock typed by the user; blank or invalid becomes 0 for the server to reject. */
function toInt(s: string): number {
	const n = Number(s.replace(/[.\s]/g, ''));
	return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function toProductInput(f: ProductForm): ProductInput {
	return {
		category_id: f.categoryId,
		name: f.name.trim(),
		slug: f.slug.trim() || undefined,
		description: f.description,
		status: f.status,
		option_names: usableOptions(f.options).map((o) => o.name),
		variants: f.variants.map((v) => ({
			id: v.id,
			sku: v.sku.trim(),
			options: v.options,
			price: parseRupiahInput(v.price),
			compare_at_price: v.compareAtPrice.trim() ? parseRupiahInput(v.compareAtPrice) : null,
			weight_gram: toInt(v.weightGram),
			is_active: v.isActive,
			initial_stock: v.id ? 0 : toInt(v.initialStock)
		})),
		images: f.images.map((i) => ({ url: i.url, alt: i.alt.trim() }))
	};
}

export const STATUS_LABEL: Record<ProductStatus, string> = {
	draft: 'Draf',
	active: 'Aktif',
	archived: 'Diarsipkan'
};

export interface StockTarget {
	id: string;
	label: string;
	stockOnHand: number;
	stockReserved: number;
}

/**
 * Indonesian text for a server field error. Keys are server paths such as
 * "variants[2].price"; the server's English reason is only used to tell a
 * conflict ("taken") from a validation failure.
 */
export function fieldText(key: string, reason: string): string {
	const field = key.replace(/^.*\./, '').replace(/\[\d+\]$/, '');
	if (reason === 'taken') {
		return field === 'sku' ? 'SKU sudah dipakai varian lain.' : 'Sudah dipakai produk lain.';
	}
	const text: Record<string, string> = {
		name: 'Wajib diisi, maksimal 150 karakter.',
		slug: 'Gunakan huruf atau angka, maksimal 160 karakter.',
		category_id: 'Pilih kategori.',
		description: 'Maksimal 5.000 karakter.',
		status: 'Produk aktif butuh minimal satu varian aktif.',
		option_names: 'Nama opsi wajib diisi, tidak boleh sama, maksimal 3 opsi.',
		variants: 'Periksa lagi daftar varian.',
		sku: 'Huruf, angka, titik, garis bawah, atau strip; tidak boleh sama.',
		options: 'Isi semua opsi; dua varian tidak boleh sama.',
		price: 'Isi harga rupiah tanpa sen, minimal Rp 1.',
		compare_at_price: 'Harga coret harus rupiah tanpa sen dan lebih besar dari harga.',
		weight_gram: 'Berat minimal 1 gram.',
		initial_stock: 'Stok awal 0 sampai 1.000.000.',
		images: 'Maksimal 10 gambar.',
		url: 'Alamat gambar tidak valid.',
		alt: 'Maksimal 150 karakter.'
	};
	return text[field] ?? 'Belum benar.';
}
