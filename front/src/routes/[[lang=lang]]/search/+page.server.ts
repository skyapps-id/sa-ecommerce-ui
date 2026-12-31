import { error } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { catalogApi } from '#lib/server/api.js';
import { PAGE_SIZE, parseListParams } from '#lib/listing.js';
import { localeFromParam } from '#lib/i18n/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { params, url } = event;
	const locale = localeFromParam(params.lang);
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const { page, sort } = parseListParams(url);
	try {
		const products = await catalogApi(event).products.list({
			q,
			sort,
			page,
			limit: PAGE_SIZE,
			locale
		});
		return { q, products, page, sort };
	} catch (e) {
		if (e instanceof ApiError) error(503, 'Search is unavailable');
		throw e;
	}
};
