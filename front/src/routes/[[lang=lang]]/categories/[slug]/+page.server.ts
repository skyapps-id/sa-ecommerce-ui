import { error, redirect } from '@sveltejs/kit';
import { ApiError, type PublicCategory } from '@sa-ecommerce/api';
import { catalogApi } from '#lib/server/api.js';
import { PAGE_SIZE, parseListParams } from '#lib/listing.js';
import { alternatesFromSlugs, localeFromParam } from '#lib/i18n/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { params, url, setHeaders } = event;
	const api = catalogApi(event);
	const locale = localeFromParam(params.lang);
	const { page, sort, place } = parseListParams(url);

	let category: PublicCategory;
	try {
		category = await api.categories.getBySlug(params.slug, locale);
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Category not found');
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}
	const alternates = alternatesFromSlugs('/categories/', category.slugs);
	// A slug from another language moves to this language's slug.
	if (category.slug !== params.slug) redirect(301, `${alternates[locale]}${url.search}`);

	try {
		const [children, products] = await Promise.all([
			api.categories.list({ parent_id: category.id, limit: 50, locale }),
			api.products.list({ category: category.slug, place, sort, page, limit: PAGE_SIZE, locale })
		]);
		setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
		return { category, children: children.list, products, page, sort, place, alternates };
	} catch (e) {
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}
};
