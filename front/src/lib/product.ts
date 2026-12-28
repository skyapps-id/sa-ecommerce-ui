import type { PublicProduct, PublicProductVariant } from '@sa-ecommerce/api';

export type Selection = Record<string, string>;

/** Values of one option in the order variants list them. */
export function optionValues(product: PublicProduct, name: string): string[] {
	return [...new Set(product.variants.map((v) => v.options[name]).filter(Boolean))];
}

/**
 * Starting selection: the first variant in stock, else the first variant, so
 * the page opens on something that can be bought.
 */
export function initialSelection(product: PublicProduct): Selection {
	const v = product.variants.find((x) => x.in_stock) ?? product.variants[0];
	return v ? { ...v.options } : {};
}

/** The variant matching every selected option, if any. */
export function findVariant(
	product: PublicProduct,
	selection: Selection
): PublicProductVariant | undefined {
	return product.variants.find((v) =>
		product.option_names.every((name) => v.options[name] === selection[name])
	);
}

/**
 * Whether choosing value for option name, keeping the other choices, leads to
 * a variant that exists and is in stock. Used to grey out choices.
 */
export function isChoiceAvailable(
	product: PublicProduct,
	selection: Selection,
	name: string,
	value: string
): boolean {
	const v = findVariant(product, { ...selection, [name]: value });
	return !!v && v.in_stock;
}

/**
 * Choosing a value that has no variant with the other choices moves to the
 * closest variant that has it, instead of leaving an impossible selection.
 */
export function choose(
	product: PublicProduct,
	selection: Selection,
	name: string,
	value: string
): Selection {
	const next = { ...selection, [name]: value };
	if (findVariant(product, next)) return next;
	const candidates = product.variants.filter((v) => v.options[name] === value);
	const best = candidates.find((v) => v.in_stock) ?? candidates[0];
	return best ? { ...best.options } : next;
}

/** Lowest and highest variant price. */
export function priceRange(product: PublicProduct): { min: number; max: number } {
	const prices = product.variants.map((v) => v.price);
	return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Meta description from product text: one line, at most 160 characters. */
export function metaDescription(text: string, fallback: string): string {
	const flat = text.replace(/\s+/g, ' ').trim();
	if (!flat) return fallback;
	return flat.length <= 160 ? flat : `${flat.slice(0, 157).trimEnd()}…`;
}
