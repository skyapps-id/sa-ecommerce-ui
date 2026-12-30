import { fail, redirect } from '@sveltejs/kit';
import { localeFromParam } from '#lib/i18n/index.js';
import { afterSignIn, failureOf, secret, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import { forgetCartCount } from '#lib/server/cart.js';
import { setSession } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	if (locals.customer) {
		redirect(303, afterSignIn(url.searchParams.get('redirect'), localeFromParam(params.lang)));
	}
};

export const actions: Actions = {
	default: async (event) => {
		const data = await event.request.formData();
		const values = {
			name: text(data, 'name'),
			email: text(data, 'email'),
			phone: text(data, 'phone')
		};
		try {
			const session = await customerApi(event).auth.register(
				{
					...values,
					phone: values.phone || undefined,
					password: secret(data, 'password')
				},
				localeFromParam(event.params.lang)
			);
			setSession(event.cookies, session.token);
			// Recount on the next page, which merges the guest cart into the account.
			forgetCartCount(event.cookies);
		} catch (e) {
			return fail(400, { values, ...failureOf(e) });
		}
		const locale = localeFromParam(event.params.lang);
		redirect(303, afterSignIn(event.url.searchParams.get('redirect'), locale));
	}
};
