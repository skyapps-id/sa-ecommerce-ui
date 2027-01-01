import { fail } from '@sveltejs/kit';
import { ApiError, type Cart } from '@sa-ecommerce/api';
import { text } from '#lib/forms.js';
import { localeFromParam } from '#lib/i18n/index.js';
import { cartApi } from '#lib/server/cart.js';
import { requireOrders } from '#lib/server/store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	// Prices and stock are read fresh on every visit (server RFC 0004 §3).
	event.setHeaders({ 'cache-control': 'private, no-store' });
	await requireOrders(event.fetch, localeFromParam(event.params.lang));
	let cart: Cart | null = null;
	try {
		cart = await cartApi(event, localeFromParam(event.params.lang)).current();
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
	}
	return { cart };
};

/** A failed change, tied to the line it was for. */
function failure(e: unknown, variantId: string) {
	if (!(e instanceof ApiError)) throw e;
	return fail(e.status >= 400 && e.status < 500 ? e.status : 503, {
		variantId,
		code: e.code,
		details: e.details ?? {}
	});
}

export const actions: Actions = {
	quantity: async (event) => {
		const data = await event.request.formData();
		const variantId = text(data, 'variant_id');
		const quantity = Number(text(data, 'quantity'));
		if (!Number.isInteger(quantity) || quantity < 0) {
			return fail(400, {
				variantId,
				code: 'VALIDATION_FAILED',
				details: {} as Record<string, string>
			});
		}
		try {
			await cartApi(event, localeFromParam(event.params.lang)).setQuantity(variantId, quantity);
		} catch (e) {
			return failure(e, variantId);
		}
		return { updated: variantId };
	},
	remove: async (event) => {
		const data = await event.request.formData();
		const variantId = text(data, 'variant_id');
		try {
			await cartApi(event, localeFromParam(event.params.lang)).remove(variantId);
		} catch (e) {
			return failure(e, variantId);
		}
		return { removed: variantId };
	}
};
