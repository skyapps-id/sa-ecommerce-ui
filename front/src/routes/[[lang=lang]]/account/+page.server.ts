import { fail, redirect } from '@sveltejs/kit';
import { localizePath, localeFromParam } from '#lib/i18n/index.js';
import { failureOf, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import { forgetCartCount } from '#lib/server/cart.js';
import { clearSession } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

/** Extras of the page: it still opens when one of them cannot be read. */
const orNull = <T>(p: Promise<T>): Promise<T | null> => p.catch(() => null);

export const load: PageServerLoad = async (event) => {
	const api = customerApi(event);
	const [loyalty, orders, addresses] = await Promise.all([
		orNull(api.account.loyalty()),
		orNull(api.orders.mine({ page: 1, limit: 1 })),
		orNull(api.account.addresses.list())
	]);
	return {
		loyalty,
		orders: orders?.list ?? null,
		addresses: addresses?.list ?? null
	};
};

export const actions: Actions = {
	profile: async (event) => {
		const data = await event.request.formData();
		try {
			await customerApi(event).account.update({
				name: text(data, 'name'),
				phone: text(data, 'phone')
			});
		} catch (e) {
			return fail(400, failureOf(e));
		}
		return { saved: true };
	},

	verify: async (event) => {
		try {
			await customerApi(event).account.sendVerification(localeFromParam(event.params.lang));
		} catch (e) {
			return fail(400, { verifyCode: failureOf(e).code });
		}
		return { verificationSent: true };
	},

	logout: async (event) => {
		try {
			await customerApi(event).auth.logout();
		} catch {
			// The cookie goes either way; an orphaned session expires by itself.
		}
		clearSession(event.cookies);
		// The account's cart stays with the account.
		forgetCartCount(event.cookies);
		redirect(303, localizePath('/', localeFromParam(event.params.lang)));
	}
};
