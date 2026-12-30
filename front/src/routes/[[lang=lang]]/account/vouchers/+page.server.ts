import { error, fail } from '@sveltejs/kit';
import { ApiError, type PromotionReason } from '@sa-ecommerce/api';
import { failureOf, text } from '#lib/forms.js';
import { localeFromParam } from '#lib/i18n/index.js';
import { customerApi } from '#lib/server/api.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	// The layout sends a guest to the login page.
	if (!event.locals.customer) return { vouchers: [] };
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		const { list } = await customerApi(event).account.vouchers.list(
			localeFromParam(event.params.lang)
		);
		return { vouchers: list };
	} catch (e) {
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}
};

export const actions: Actions = {
	default: async (event) => {
		const code = text(await event.request.formData(), 'code');
		try {
			await customerApi(event).account.vouchers.save(code);
		} catch (e) {
			const f = failureOf(e);
			return fail(400, {
				typed: code,
				code: f.code ?? 'VOUCHER_NOT_FOUND',
				reason: (f.errors?.reason ?? '') as PromotionReason | ''
			});
		}
		return { saved: true };
	}
};
