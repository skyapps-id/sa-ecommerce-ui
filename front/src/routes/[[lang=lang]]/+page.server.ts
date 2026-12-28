import {
	ApiError,
	type PublicBanner,
	type PublicCategory,
	type PublicFlashSale,
	type PublicProductSummary
} from '@sa-ecommerce/api';
import { localeFromParam } from '#lib/i18n/index.js';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, setHeaders }) => {
	const api = serverApi(fetch);
	const locale = localeFromParam(params.lang);
	let categories: PublicCategory[] = [];
	let products: PublicProductSummary[] = [];
	let onSale: PublicProductSummary[] = [];
	let banners: PublicBanner[] = [];
	let flashSale: PublicFlashSale | null = null;
	let apiDown = false;
	try {
		const [cats, newest, deals, slides, flash] = await Promise.all([
			api.categories.list({ top_level: true, limit: 12, locale }),
			api.products.list({ sort: 'newest', limit: 8, locale }),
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
		products = newest.list;
		onSale = deals.list;
		banners = slides.list;
		flashSale = flash.flash_sale;
	} catch (e) {
		// The page still renders (and stays indexable) when the API is down.
		if (!(e instanceof ApiError)) throw e;
		apiDown = true;
	}

	// Short shared cache: crawlers and repeat visitors get the SSR HTML fast.
	if (!apiDown) setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });

	return { banners, categories, products, onSale, flashSale, apiDown };
};
