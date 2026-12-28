import { error } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import { PAGE_SIZE, parseListParams } from '#lib/listing.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, url }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const { page, sort } = parseListParams(url);
	try {
		const products = await serverApi(fetch).products.list({ q, sort, page, limit: PAGE_SIZE });
		return { q, products, page, sort };
	} catch (e) {
		if (e instanceof ApiError)
			error(503, 'Pencarian sedang tidak bisa dimuat. Coba lagi sebentar lagi.');
		throw e;
	}
};
