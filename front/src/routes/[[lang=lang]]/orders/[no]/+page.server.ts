import { error, fail, redirect } from '@sveltejs/kit';
import { ApiError } from '@sa-ecommerce/api';
import { localeFromParam } from '#lib/i18n/index.js';
import { customerApi } from '#lib/server/api.js';
import { orderToken, rememberOrder, toPayment } from '#lib/server/orders.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { params, url, cookies, locals } = event;
	// A link with ?token= (e.g. from an email) opens the order in this browser too.
	const fromLink = url.searchParams.get('token');
	if (fromLink) {
		rememberOrder(cookies, params.no, fromLink);
		redirect(303, url.pathname);
	}
	// Status changes with payment: never cached.
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		const order = await customerApi(event).orders.get(params.no, orderToken(cookies, params.no));
		return { order, guest: !locals.customer };
	} catch (e) {
		if (e instanceof ApiError && (e.status === 404 || e.code === 'ORDER_NOT_FOUND')) {
			error(404, 'Order not found');
		}
		throw e;
	}
};

function failure(e: unknown, action: 'pay' | 'cancel') {
	if (!(e instanceof ApiError)) throw e;
	return fail(e.status >= 400 && e.status < 500 ? e.status : 503, { action, code: e.code });
}

export const actions: Actions = {
	pay: async (event) => {
		const { params, cookies } = event;
		let url: string;
		try {
			({ redirect_url: url } = await customerApi(event).orders.pay(
				params.no,
				orderToken(cookies, params.no),
				localeFromParam(params.lang)
			));
		} catch (e) {
			return failure(e, 'pay');
		}
		toPayment(url, event.url.pathname);
	},
	cancel: async (event) => {
		const { params, cookies } = event;
		try {
			await customerApi(event).orders.cancel(params.no, orderToken(cookies, params.no));
		} catch (e) {
			return failure(e, 'cancel');
		}
		return { action: 'cancel' as const, cancelled: true };
	}
};
