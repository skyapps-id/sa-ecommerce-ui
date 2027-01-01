import { error, fail, type RequestEvent } from '@sveltejs/kit';
import {
	ApiError,
	fieldErrors,
	type Bank,
	type BankAccount,
	type Order,
	type PaymentOptions
} from '@sa-ecommerce/api';
import { refundAccountInput } from '#lib/bank.js';
import { text } from '#lib/forms.js';
import { localeFromParam } from '#lib/i18n/index.js';
import { customerApi } from '#lib/server/api.js';
import { orderToken, rememberOrders, toPayment } from '#lib/server/orders.js';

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

/** What a refund may go to, while the shopper still has a say in it. */
async function refundChoices(event: OrderEvent, order: Order) {
	const none = { banks: [] as Bank[], accounts: [] as BankAccount[] };
	const asked = order.refund
		? order.refund.status !== 'done'
		: order.cod_due === '0' && (order.status === 'PAID' || order.status === 'PROCESSING');
	if (!asked) return none;
	const { account } = customerApi(event);
	try {
		const [banks, accounts] = await Promise.all([
			account.banks(),
			event.locals.customer ? account.bankAccounts.list() : none.accounts
		]);
		return { banks, accounts };
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return none;
	}
}

/** One order, as the shopper may see it: signed in, or by the token in this browser. */
export async function loadOrder(event: OrderEvent & { depends: (dep: `app:${string}`) => void }) {
	const { params, cookies, locals } = event;
	// The page reads the order again when the server says it changed.
	event.depends('app:order');
	// Status changes with payment: never cached.
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		const token = orderToken(cookies, params.no);
		const order = await customerApi(event).orders.get(params.no, token);
		// The token opens the other orders of the checkout as well.
		const others = (order.bill?.orders ?? []).map((o) => o.order_no);
		if (token && others.some((no) => !orderToken(cookies, no))) {
			rememberOrders(cookies, [params.no, ...others], token);
		}
		return {
			order,
			guest: !locals.customer,
			refundTo: await refundChoices(event, order),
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

function failure(
	e: unknown,
	action: 'pay' | 'cancel' | 'complete' | 'review' | 'refundAccount' | 'transfer'
) {
	if (!(e instanceof ApiError)) throw e;
	return fail(e.status >= 400 && e.status < 500 ? e.status : 503, {
		action,
		code: e.code,
		errors: fieldErrors(e)
	});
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
	/** Sends the picture of a bank transfer. */
	transfer: async (event: OrderEvent) => {
		const { params, cookies } = event;
		const form = await event.request.formData();
		const input = new FormData();
		const proof = form.get('proof');
		if (proof instanceof File) input.set('proof', proof);
		input.set('sender_name', text(form, 'sender_name'));
		try {
			await customerApi(event).orders.submitTransfer(
				params.no,
				input,
				orderToken(cookies, params.no)
			);
		} catch (e) {
			return failure(e, 'transfer');
		}
		return { action: 'transfer' as const, proofSent: true };
	},
	cancel: async (event: OrderEvent) => {
		const { params, cookies } = event;
		const form = await event.request.formData();
		// "Other" sends its own words.
		const reason = text(form, 'reason_other').trim() || text(form, 'reason');
		try {
			const order = await customerApi(event).orders.cancel(
				params.no,
				orderToken(cookies, params.no),
				{ reason: reason.slice(0, 300), refund_account: refundAccountInput(form) }
			);
			// While it is packed the store has to agree first.
			const cancelled = order.status === 'CANCELLED';
			return { action: 'cancel' as const, cancelled, requested: !cancelled };
		} catch (e) {
			return failure(e, 'cancel');
		}
	},
	/** Says where a refund goes. */
	refundAccount: async (event: OrderEvent) => {
		const { params, cookies } = event;
		const input = refundAccountInput(await event.request.formData());
		try {
			await customerApi(event).orders.setRefundAccount(
				params.no,
				input ?? {},
				orderToken(cookies, params.no)
			);
		} catch (e) {
			return failure(e, 'refundAccount');
		}
		return { action: 'refundAccount' as const, refundSaved: true };
	},
	/** Writes or changes the review of one item. */
	review: async (event: OrderEvent) => {
		const { params, cookies } = event;
		const form = await event.request.formData();
		try {
			await customerApi(event).orders.review(
				params.no,
				text(form, 'variant_id'),
				{ rating: Number(text(form, 'rating')) || 0, comment: text(form, 'comment') },
				orderToken(cookies, params.no)
			);
		} catch (e) {
			return failure(e, 'review');
		}
		return { action: 'review' as const, reviewed: true };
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
