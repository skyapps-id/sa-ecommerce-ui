import { error, redirect } from '@sveltejs/kit';
import { ApiError, type PublicProduct } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import { alternatesFromSlugs, localeFromParam } from '#lib/i18n/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, setHeaders }) => {
	const locale = localeFromParam(params.lang);
	let product: PublicProduct;
	try {
		product = await serverApi(fetch).products.getBySlug(params.slug, locale);
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Product not found');
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}
	const alternates = alternatesFromSlugs('/products/', product.slugs);
	// A slug from another language moves to this language's slug.
	if (product.slug !== params.slug) redirect(301, alternates[locale]);

	// Short cache: stock changes, but a minute of staleness is fine for crawlers.
	setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
	return { product, alternates };
};
