import { fail } from '@sveltejs/kit';
import { localeFromParam } from '#lib/i18n/index.js';
import { failureOf, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async (event) => {
		const email = text(await event.request.formData(), 'email');
		try {
			await customerApi(event).auth.forgotPassword(email, localeFromParam(event.params.lang));
		} catch (e) {
			return fail(400, { email, ...failureOf(e) });
		}
		return { email, sent: true };
	}
};
