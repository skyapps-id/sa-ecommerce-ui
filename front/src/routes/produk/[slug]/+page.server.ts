import { error } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, setHeaders }) => {
	try {
		const product = await serverApi(fetch).products.getBySlug(params.slug);
		// Short cache: stock changes, but a minute of staleness is fine for crawlers.
		setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
		return { product };
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Produk tidak ditemukan');
		if (e instanceof ApiError)
			error(503, 'Produk sedang tidak bisa dimuat. Coba lagi sebentar lagi.');
		throw e;
	}
};
