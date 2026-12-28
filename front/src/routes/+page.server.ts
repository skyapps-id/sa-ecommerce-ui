import { ApiError, type Category } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, setHeaders }) => {
	let categories: Category[] = [];
	let apiDown = false;
	try {
		const res = await serverApi(fetch).categories.list({
			top_level: true,
			is_active: true,
			limit: 12
		});
		categories = res.list;
	} catch (e) {
		// The page still renders (and stays indexable) when the API is down.
		if (!(e instanceof ApiError)) throw e;
		apiDown = true;
	}

	// Short shared cache: crawlers and repeat visitors get the SSR HTML fast.
	if (!apiDown) setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });

	return { categories, apiDown };
};
