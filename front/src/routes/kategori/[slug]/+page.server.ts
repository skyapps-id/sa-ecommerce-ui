import { error } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import { PAGE_SIZE, parseListParams } from '#lib/listing.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, url, setHeaders }) => {
	const api = serverApi(fetch);
	const { page, sort } = parseListParams(url);
	try {
		const category = await api.categories.getBySlug(params.slug);
		const [children, products] = await Promise.all([
			api.categories.list({ parent_id: category.id, limit: 50 }),
			api.products.list({ category: category.slug, sort, page, limit: PAGE_SIZE })
		]);
		setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
		return { category, children: children.list, products, page, sort };
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Kategori tidak ditemukan');
		if (e instanceof ApiError)
			error(503, 'Toko sedang tidak bisa dimuat. Coba lagi sebentar lagi.');
		throw e;
	}
};
