import type { Category, CategorySpec, ProductInput, ProductSpec } from '@sa-ecommerce/api';

/** At most 50 specifications per product or category (server RFC 0004 §1). */
export const MAX_SPECS = 50;
/** At most 4 of them stand out as tiles on the product page. */
export const MAX_HIGHLIGHTS = 4;

/** One editable specification. An empty English text shows the Indonesian one. */
export interface SpecRow {
	name: string;
	value: string;
	nameEn: string;
	valueEn: string;
	highlight: boolean;
	/** Offered by the category: it goes away with the category while it is empty. */
	suggested: boolean;
}

export const emptySpec = (): SpecRow => ({
	name: '',
	value: '',
	nameEn: '',
	valueEn: '',
	highlight: false,
	suggested: false
});

export const specRows = (specs: (ProductSpec | CategorySpec)[]): SpecRow[] =>
	specs.map((s) => {
		const en = s.translations.en;
		return {
			name: s.name,
			value: 'value' in s ? s.value : '',
			nameEn: en?.name ?? '',
			valueEn: en && 'value' in en ? en.value : '',
			highlight: s.is_highlight,
			suggested: false
		};
	});

/** The rows of a category, or of its nearest parent that has any. */
export function categorySpecs(categories: Category[], id: string): CategorySpec[] {
	const seen = new Set<string>();
	let c = categories.find((x) => x.id === id);
	while (c && !seen.has(c.id)) {
		if (c.specs.length) return c.specs;
		seen.add(c.id);
		const parent = c.parent_id;
		c = categories.find((x) => x.id === parent);
	}
	return [];
}

export const highlightsFull = (rows: SpecRow[]) =>
	rows.filter((r) => r.highlight).length >= MAX_HIGHLIGHTS;

const filled = (r: SpecRow) => !!(r.value.trim() || r.valueEn.trim());

/** Keeps what was typed and adds the category's rows that are not there yet. */
export function suggestSpecs(rows: SpecRow[], template: CategorySpec[]): SpecRow[] {
	const kept = rows.filter((r) => filled(r) || !r.suggested);
	const names = new Set(kept.map((r) => r.name.trim().toLowerCase()));
	let left = MAX_HIGHLIGHTS - kept.filter((r) => r.highlight).length;
	const added = specRows(template)
		.filter((r) => !names.has(r.name.toLowerCase()))
		.map((r) => ({ ...r, highlight: r.highlight && left-- > 0, suggested: true }));
	return [...kept, ...added].slice(0, Math.max(kept.length, MAX_SPECS));
}

/** Rows without a value are not saved. */
export const productSpecInput = (rows: SpecRow[]): NonNullable<ProductInput['specs']> =>
	rows.filter(filled).map((r) => ({
		name: r.name.trim(),
		value: r.value.trim(),
		is_highlight: r.highlight,
		translations: { en: { name: r.nameEn.trim(), value: r.valueEn.trim() } }
	}));

const named = (r: SpecRow) => !!(r.name.trim() || r.nameEn.trim());

export const categorySpecInput = (rows: SpecRow[]) =>
	rows.filter(named).map((r) => ({
		name: r.name.trim(),
		is_highlight: r.highlight,
		translations: { en: { name: r.nameEn.trim() } }
	}));

/** Server errors count the rows that were sent; this points them at the form's rows. */
export function specErrorKey(key: string, rows: SpecRow[], of: 'product' | 'category'): string {
	const sent = rows.flatMap((r, i) => ((of === 'product' ? filled(r) : named(r)) ? [i] : []));
	return key.replace(/^specs\[(\d+)\]/, (_, n) => `specs[${sent[Number(n)] ?? n}]`);
}

/** Swaps row i with its neighbour. */
export function moveSpec(rows: SpecRow[], i: number, by: -1 | 1): SpecRow[] {
	const out = [...rows];
	[out[i], out[i + by]] = [out[i + by], out[i]];
	return out;
}
