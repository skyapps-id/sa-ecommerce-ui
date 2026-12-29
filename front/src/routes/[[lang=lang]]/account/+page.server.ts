import { fail, redirect } from '@sveltejs/kit';
import { localizePath, localeFromParam } from '#lib/i18n/index.js';
import { failureOf, secret, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import { forgetCartCount } from '#lib/server/cart.js';
import { clearSession } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

/** The profile still opens when points cannot be read. */
export const load: PageServerLoad = async (event) => {
	try {
		return { loyalty: await customerApi(event).account.loyalty() };
	} catch {
		return { loyalty: null };
	}
};

export const actions: Actions = {
	profile: async (event) => {
		const data = await event.request.formData();
		const values = { name: text(data, 'name'), phone: text(data, 'phone') };
		try {
			await customerApi(event).account.update(values);
		} catch (e) {
			return fail(400, { form: 'profile' as const, values, ...failureOf(e) });
		}
		return { form: 'profile' as const, saved: true };
	},

	password: async (event) => {
		const data = await event.request.formData();
		try {
			await customerApi(event).account.changePassword({
				current_password: secret(data, 'current_password'),
				new_password: secret(data, 'new_password')
			});
		} catch (e) {
			return fail(400, { form: 'password' as const, ...failureOf(e) });
		}
		return { form: 'password' as const, saved: true };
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
