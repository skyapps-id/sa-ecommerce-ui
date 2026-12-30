import { error, json } from '@sveltejs/kit';
import { ApiError, type ReviewSort } from '@sa-ecommerce/api';
import { REVIEWS_PER_PAGE } from '#lib/review.js';
import { serverApi } from '#lib/server/api.js';
import type { RequestHandler } from './$types';

/** More of a product's reviews: another page, star or order. The API checks the values. */
export const GET: RequestHandler = async ({ params, url, fetch, setHeaders }) => {
	const star = url.searchParams.get('rating');
	setHeaders({ 'cache-control': 'no-store' });
	try {
		return json(
			await serverApi(fetch).reviews.list(params.id, {
				rating: star ? [star] : undefined,
				sort: (url.searchParams.get('sort') ?? 'newest') as ReviewSort,
				page: Number(url.searchParams.get('page')) || 1,
				limit: REVIEWS_PER_PAGE
			})
		);
	} catch (e) {
		if (e instanceof ApiError) error(e.status >= 400 && e.status < 500 ? e.status : 503, e.code);
		throw e;
	}
};
