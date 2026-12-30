import { error, json } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { cartApi } from '#lib/server/cart.js';
import type { RequestHandler } from './$types';

/**
 * Saves the note of a cart line while the shopper stays on the cart or
 * checkout page. Relayed so the cart token and session stay in this server's
 * cookies.
 */
export const PUT: RequestHandler = async (event) => {
	const body = (await event.request.json().catch(() => null)) as Record<string, unknown> | null;
	if (typeof body?.variant_id !== 'string' || typeof body.note !== 'string') {
		error(400, 'Invalid JSON');
	}
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		await cartApi(event, 'id').setNote(body.variant_id, body.note);
		return json({});
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return json({ code: e.code }, { status: e.status >= 500 ? 502 : e.status });
	}
};
