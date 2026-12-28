import { fail, redirect } from '@sveltejs/kit';
import { localeFromParam } from '#lib/i18n/index.js';
import { afterSignIn, failureOf, secret, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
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
			const session = await customerApi(event).auth.register({
				...values,
				phone: values.phone || undefined,
				password: secret(data, 'password')
			});
			setSession(event.cookies, session.token);
		} catch (e) {
			return fail(400, { values, ...failureOf(e) });
		}
		const locale = localeFromParam(event.params.lang);
		redirect(303, afterSignIn(event.url.searchParams.get('redirect'), locale));
	}
};
