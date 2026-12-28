import { error, fail, redirect } from '@sveltejs/kit';
import { failureOf, text } from '#lib/forms.js';
import { addressInput, addressValues, inputOf, needsPin, needsRegion } from '#lib/address.js';
import { customerApi } from '#lib/server/api.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { list } = await customerApi(event).account.addresses.list();
	const editId = event.url.searchParams.get('edit');
	const editing = editId ? list.find((a) => a.id === editId) : undefined;
	if (editId && !editing) error(404, 'Address not found');
	// ?new and ?edit= open the form dialog, so back and reload keep it open.
	return { addresses: list, editing: editing ?? null, creating: event.url.searchParams.has('new') };
};

// Each action ends with a redirect back to the list (?done=), so a reload never
// resubmits and an edit form closes after saving.
export const actions: Actions = {
	save: async (event) => {
		const data = await event.request.formData();
		const id = text(data, 'id');
		const values = addressValues(data);
		const isDefault = data.get('is_default') === 'on';
		const input = addressInput(values, isDefault);
		const api = customerApi(event).account.addresses;
		try {
			if (id) await api.update(id, input);
			else await api.create(input);
		} catch (e) {
			return fail(400, { action: 'save' as const, id, values, isDefault, ...failureOf(e) });
		}
		redirect(303, `${event.url.pathname}?done=saved`);
	},

	makeDefault: async (event) => {
		const id = text(await event.request.formData(), 'id');
		const api = customerApi(event).account.addresses;
		try {
			const { list } = await api.list();
			const a = list.find((x) => x.id === id);
			if (!a) return fail(404, { action: 'makeDefault' as const, code: 'ADDRESS_NOT_FOUND' });
			// An address from before regions or pins cannot be saved until it has them.
			if (needsRegion(a) || needsPin(a))
				return fail(400, { action: 'makeDefault' as const, code: 'VALIDATION_FAILED' });
			await api.update(id, { ...inputOf(a), is_default: true });
		} catch (e) {
			return fail(400, { action: 'makeDefault' as const, ...failureOf(e) });
		}
		redirect(303, `${event.url.pathname}?done=saved`);
	},

	delete: async (event) => {
		const id = text(await event.request.formData(), 'id');
		try {
			await customerApi(event).account.addresses.remove(id);
		} catch (e) {
			return fail(400, { action: 'delete' as const, ...failureOf(e) });
		}
		redirect(303, `${event.url.pathname}?done=deleted`);
	}
};
