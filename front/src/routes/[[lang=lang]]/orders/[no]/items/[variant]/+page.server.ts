import { error } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { localeFromParam } from '#lib/i18n/index.js';
import { customerApi } from '#lib/server/api.js';
import { orderToken } from '#lib/server/orders.js';
import type { PageServerLoad } from './$types';

/** For the signed-in shopper and guests alike: the same access as the order. */
export const load: PageServerLoad = async (event) => {
	const { params, cookies } = event;
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		return {
			item: await customerApi(event).orders.item(
				params.no,
				params.variant,
				orderToken(cookies, params.no),
				localeFromParam(params.lang)
			)
		};
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Order not found');
		throw e;
	}
};
