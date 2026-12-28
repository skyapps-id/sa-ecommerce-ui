import { error, json } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import type { RequestHandler } from './$types';

const CODE = /^\d{2}(\.\d{2}(\.\d{2})?)?$/;

/**
 * Region list for the address form: provinces, or the regions under ?parent=.
 * Relayed so the browser never needs the API's address (server RFC 0007).
 */
export const GET: RequestHandler = async ({ url, fetch, setHeaders }) => {
	const parent = url.searchParams.get('parent') ?? '';
	if (parent && !CODE.test(parent)) error(404, 'Region not found');
	const regions = serverApi(fetch).regions;
	try {
		const { list } = parent ? await regions.children(parent) : await regions.provinces();
		setHeaders({ 'cache-control': 'public, max-age=86400' });
		return json(list);
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Region not found');
		throw e;
	}
};
