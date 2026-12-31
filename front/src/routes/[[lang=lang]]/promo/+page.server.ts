import { error } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { catalogApi } from '#lib/server/api.js';
import { storePromotions } from '#lib/server/promotions.js';
import { PAGE_SIZE, parseListParams } from '#lib/listing.js';
import { localeFromParam } from '#lib/i18n/index.js';
import type { PageServerLoad } from './$types';

/** Products with a struck-through price; the biggest discount comes first unless ?sort= says otherwise. */
export const load: PageServerLoad = async (event) => {
	const { fetch, params, url, setHeaders } = event;
	const locale = localeFromParam(params.lang);
	const { page, sort, place } = parseListParams(url, 'discount');
	try {
		const [products, promotions] = await Promise.all([
			catalogApi(event).products.list({
				on_sale: true,
				place,
				sort,
				page,
				limit: PAGE_SIZE,
				locale
			}),
			page === 1 ? storePromotions(fetch, locale) : []
		]);
		setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
		return { products, promotions, page, sort, place };
	} catch (e) {
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}
};
