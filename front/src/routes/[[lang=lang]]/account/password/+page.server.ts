import { fail } from '@sveltejs/kit';
import { failureOf, secret } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async (event) => {
		const data = await event.request.formData();
		try {
			await customerApi(event).account.changePassword({
				current_password: secret(data, 'current_password'),
				new_password: secret(data, 'new_password')
			});
		} catch (e) {
			return fail(400, failureOf(e));
		}
		return { saved: true };
	}
};
