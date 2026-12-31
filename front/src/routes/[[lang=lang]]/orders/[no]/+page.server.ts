import { redirect } from '@sveltejs/kit';
import { localeFromParam, localizePath } from '#lib/i18n/index.js';
import { rememberOrders } from '#lib/server/orders.js';
import { loadOrder, orderActions } from '#lib/server/order-page.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { params, url, cookies, locals } = event;
	// A link with ?token= (e.g. from an email) opens the order in this browser too.
	const fromLink = url.searchParams.get('token');
	if (fromLink) {
		rememberOrders(cookies, [params.no], fromLink);
		redirect(303, url.pathname);
	}
	// Signed in: the same order inside the account pages (the payment page returns here).
	if (locals.customer) {
		redirect(
			303,
			localizePath(`/account/orders/${encodeURIComponent(params.no)}`, localeFromParam(params.lang))
		);
	}
	return loadOrder(event);
};

export const actions: Actions = orderActions;
