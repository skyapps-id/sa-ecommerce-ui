import type { PublicCategory, PublicProductSummary } from '@sa-ecommerce/api';

/** Products beside the category's own card on a home page shelf. */
export const SHELF_PRODUCTS = 4;
export const MAX_SHELVES = 3;

/** Products under "new arrivals". */
export const NEWEST_PRODUCTS = 10;

export interface CategoryProducts {
	category: PublicCategory;
	products: PublicProductSummary[];
}

export interface Shelf {
	category: PublicCategory;
	/** Photo for the category's card: a product that is not on the shelf, if any. */
	cover: string;
	products: PublicProductSummary[];
}

/** The photo that stands for a category; '' when none of its products has one. */
export function categoryPhoto(products: PublicProductSummary[]): string {
	return products.find((p) => p.image_url)?.image_url ?? '';
}

/**
 * Home page shelves: the first categories with enough products that have a
 * photo and can be bought, here or in another shop, to fill a row.
 */
export function buildShelves(groups: CategoryProducts[]): Shelf[] {
	const shelves: Shelf[] = [];
	for (const { category, products } of groups) {
		const good = products.filter((p) => p.image_url && (p.in_stock || p.shop_only));
		if (good.length < SHELF_PRODUCTS) continue;
		shelves.push({
			category,
			cover: (good[SHELF_PRODUCTS] ?? good[0]).image_url ?? '',
			products: good.slice(0, SHELF_PRODUCTS)
		});
		if (shelves.length === MAX_SHELVES) break;
	}
	return shelves;
}

/** New arrivals without the products a shelf already shows. */
export function newestBesides(
	products: PublicProductSummary[],
	shelves: Shelf[]
): PublicProductSummary[] {
	const shown = new Set(shelves.flatMap((s) => s.products.map((p) => p.id)));
	return products.filter((p) => !shown.has(p.id)).slice(0, NEWEST_PRODUCTS);
}
