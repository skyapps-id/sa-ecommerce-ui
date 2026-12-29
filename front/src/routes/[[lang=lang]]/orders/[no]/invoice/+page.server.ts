import { redirect } from '@sveltejs/kit';
import { localeFromParam, localizePath } from '#lib/i18n/index.js';
import { loadOrder } from '#lib/server/order-page.js';
import type { PageServerLoad } from './$types';

/** For the signed-in shopper and guests alike: the same access as the order. */
export const load: PageServerLoad = async (event) => {
	const { order } = await loadOrder(event);
	if (!order.invoice) {
		// Not paid yet: there is no invoice to show.
		const { no, lang } = event.params;
		redirect(303, localizePath(`/orders/${encodeURIComponent(no)}`, localeFromParam(lang)));
	}
	return { order, invoice: order.invoice };
};
