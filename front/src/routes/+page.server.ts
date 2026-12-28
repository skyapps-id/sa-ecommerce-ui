import { ApiError, type Category, type PublicProductSummary } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, setHeaders }) => {
	const api = serverApi(fetch);
	let categories: Category[] = [];
	let products: PublicProductSummary[] = [];
	let apiDown = false;
	try {
		const [cats, newest] = await Promise.all([
			api.categories.list({ top_level: true, limit: 12 }),
			api.products.list({ sort: 'newest', limit: 8 })
		]);
		categories = cats.list;
		products = newest.list;
	} catch (e) {
		// The page still renders (and stays indexable) when the API is down.
		if (!(e instanceof ApiError)) throw e;
		apiDown = true;
	}

	// Short shared cache: crawlers and repeat visitors get the SSR HTML fast.
	if (!apiDown) setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });

	return { categories, products, apiDown };
};
