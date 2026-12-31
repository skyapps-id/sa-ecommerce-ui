import {
	ApiError,
	type PublicBanner,
	type PublicCategory,
	type PublicFlashSale,
	type PublicProductSummary
} from '@sa-ecommerce/api';
import { localeFromParam } from '#lib/i18n/index.js';
import { catalogApi } from '#lib/server/api.js';
import { categoryProducts } from '#lib/server/showcase.js';
import {
	buildShelves,
	categoryPhoto,
	MAX_SHELVES,
	newestBesides,
	NEWEST_PRODUCTS,
	SHELF_PRODUCTS,
	type Shelf
} from '#lib/showcase.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { fetch, params, setHeaders } = event;
	const api = catalogApi(event);
	const locale = localeFromParam(params.lang);
	let categories: PublicCategory[] = [];
	let products: PublicProductSummary[] = [];
	let onSale: PublicProductSummary[] = [];
	let banners: PublicBanner[] = [];
	let flashSale: PublicFlashSale | null = null;
	let photos: Record<string, string> = {};
	let shelves: Shelf[] = [];
	let apiDown = false;
	try {
		const [cats, newest, deals, slides, flash] = await Promise.all([
			api.categories.list({ top_level: true, limit: 12, locale }),
			api.products.list({
				sort: 'newest',
				limit: NEWEST_PRODUCTS + MAX_SHELVES * SHELF_PRODUCTS,
				locale
			}),
			api.products.list({ on_sale: true, sort: 'discount', limit: 10, locale }),
			// Without banners the page falls back to the plain welcome.
			api.banners.list(locale).catch((e) => {
				if (!(e instanceof ApiError)) throw e;
				return { list: [] };
			}),
			// The flash sale section is optional too.
			api.flashSales.current(locale).catch((e) => {
				if (!(e instanceof ApiError)) throw e;
				return { flash_sale: null };
			})
		]);
		categories = cats.list;
		onSale = deals.list;
		banners = slides.list;
		flashSale = flash.flash_sale;

		const groups = await categoryProducts(fetch, categories, locale);
		photos = Object.fromEntries(groups.map((g) => [g.category.id, categoryPhoto(g.products)]));
		shelves = buildShelves(groups);
		products = newestBesides(newest.list, shelves);
	} catch (e) {
		// The page still renders (and stays indexable) when the API is down.
		if (!(e instanceof ApiError)) throw e;
		apiDown = true;
	}

	// Short shared cache: crawlers and repeat visitors get the SSR HTML fast.
	if (!apiDown) setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });

	return { banners, categories, photos, shelves, products, onSale, flashSale, apiDown };
};
