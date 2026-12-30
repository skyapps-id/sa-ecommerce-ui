import { fail } from '@sveltejs/kit';
import { failureOf, secret, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import { clearSession } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, setHeaders }) => {
	// The address holds the link's secret: other sites must not see it.
	setHeaders({ 'referrer-policy': 'no-referrer' });
	return { token: url.searchParams.get('token') ?? '' };
};

export const actions: Actions = {
	default: async (event) => {
		const data = await event.request.formData();
		try {
			await customerApi(event).auth.resetPassword(text(data, 'token'), secret(data, 'password'));
		} catch (e) {
			return fail(400, failureOf(e));
		}
		// Every session of the account has ended, this one too.
		clearSession(event.cookies);
		return { done: true };
	}
};
