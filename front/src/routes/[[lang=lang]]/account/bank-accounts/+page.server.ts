import { fail, redirect } from '@sveltejs/kit';
import { failureOf, text } from '#lib/forms.js';
import { customerApi } from '#lib/server/api.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { account } = customerApi(event);
	const [accounts, banks] = await Promise.all([account.bankAccounts.list(), account.banks()]);
	return { accounts, banks };
};

// Each action ends with a redirect back to the list, so a reload never resubmits.
export const actions: Actions = {
	save: async (event) => {
		const data = await event.request.formData();
		const id = text(data, 'id');
		const input = {
			bank_code: text(data, 'bank_code'),
			account_number: text(data, 'account_number'),
			account_holder: text(data, 'account_holder'),
			is_default: data.get('is_default') === 'on'
		};
		const api = customerApi(event).account.bankAccounts;
		try {
			if (id) await api.update(id, input);
			else await api.create(input);
		} catch (e) {
			return fail(400, { action: 'save' as const, ...failureOf(e) });
		}
		redirect(303, `${event.url.pathname}?done=saved`);
	},

	makeDefault: async (event) => {
		const id = text(await event.request.formData(), 'id');
		const api = customerApi(event).account.bankAccounts;
		try {
			const a = (await api.list()).find((x) => x.id === id);
			if (!a) return fail(404, { action: 'makeDefault' as const, code: 'BANK_ACCOUNT_NOT_FOUND' });
			await api.update(id, {
				bank_code: a.bank_code,
				account_number: a.account_number,
				account_holder: a.account_holder,
				is_default: true
			});
		} catch (e) {
			return fail(400, { action: 'makeDefault' as const, ...failureOf(e) });
		}
		redirect(303, `${event.url.pathname}?done=saved`);
	},

	delete: async (event) => {
		const id = text(await event.request.formData(), 'id');
		try {
			await customerApi(event).account.bankAccounts.remove(id);
		} catch (e) {
			return fail(400, { action: 'delete' as const, ...failureOf(e) });
		}
		redirect(303, `${event.url.pathname}?done=deleted`);
	}
};
