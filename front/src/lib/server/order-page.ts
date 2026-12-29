import { error, fail, type RequestEvent } from '@sveltejs/kit';
import { ApiError, type PaymentOptions } from '@sa-ecommerce/api';
import { text } from '#lib/forms.js';
import { localeFromParam } from '#lib/i18n/index.js';
import { customerApi } from '#lib/server/api.js';
import { orderToken, toPayment } from '#lib/server/orders.js';

/** The order page lives at /orders/[no] (guests) and /account/orders/[no]. */
type OrderEvent = RequestEvent<{ no: string; lang?: 'en' }>;

/** What the shopper can pay with; without it the order still opens. */
export async function paymentOptions(event: RequestEvent): Promise<PaymentOptions> {
	try {
		return await customerApi(event).checkout.paymentMethods();
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return { methods: [], simulator_url: '' };
	}
}

/** One order, as the shopper may see it: signed in, or by the token in this browser. */
export async function loadOrder(event: OrderEvent & { depends: (dep: `app:${string}`) => void }) {
	const { params, cookies, locals } = event;
	// The page reads the order again while it waits for the payment.
	event.depends('app:order');
	// Status changes with payment: never cached.
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		const order = await customerApi(event).orders.get(params.no, orderToken(cookies, params.no));
		return {
			order,
			guest: !locals.customer,
			payment: order.status === 'PENDING_PAYMENT' ? await paymentOptions(event) : null,
			serverTime: new Date().toISOString()
		};
	} catch (e) {
		if (e instanceof ApiError && (e.status === 404 || e.code === 'ORDER_NOT_FOUND')) {
			error(404, 'Order not found');
		}
		throw e;
	}
}

function failure(e: unknown, action: 'pay' | 'cancel' | 'complete') {
	if (!(e instanceof ApiError)) throw e;
	return fail(e.status >= 400 && e.status < 500 ? e.status : 503, { action, code: e.code });
}

export const orderActions = {
	pay: async (event: OrderEvent) => {
		const { params, cookies } = event;
		const method = text(await event.request.formData(), 'payment_method');
		let url: string;
		try {
			({ redirect_url: url } = await customerApi(event).orders.pay(
				params.no,
				orderToken(cookies, params.no),
				method,
				localeFromParam(params.lang)
			));
		} catch (e) {
			return failure(e, 'pay');
		}
		// A code to pay with: the order page shows it.
		if (!url) return { action: 'pay' as const, started: true };
		toPayment(url, event.url.pathname);
	},
	cancel: async (event: OrderEvent) => {
		const { params, cookies } = event;
		try {
			await customerApi(event).orders.cancel(params.no, orderToken(cookies, params.no));
		} catch (e) {
			return failure(e, 'cancel');
		}
		return { action: 'cancel' as const, cancelled: true };
	},
	/** The shopper confirms the order arrived. */
	complete: async (event: OrderEvent) => {
		const { params, cookies } = event;
		try {
			await customerApi(event).orders.complete(params.no, orderToken(cookies, params.no));
		} catch (e) {
			return failure(e, 'complete');
		}
		return { action: 'complete' as const, completed: true };
	}
};
