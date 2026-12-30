import { error, json } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { customerApi } from '#lib/server/api.js';
import { orderToken } from '#lib/server/orders.js';
import type { RequestHandler } from './$types';

/** Who brings the order and where they are now; the API decides what the shopper may see. */
export const GET: RequestHandler = async (event) => {
	const { params, cookies } = event;
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		return json(await customerApi(event).orders.driver(params.no, orderToken(cookies, params.no)));
	} catch (e) {
		if (e instanceof ApiError) error(e.status >= 400 && e.status < 500 ? e.status : 503, e.code);
		throw e;
	}
};
