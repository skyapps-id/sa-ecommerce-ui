import { redirect } from '@sveltejs/kit';
import { localeFromParam } from '#lib/i18n/index.js';
import { loginHref } from '#lib/forms.js';
import type { LayoutServerLoad } from './$types';

/** Account pages need a signed-in shopper; others go to the login page and back. */
export const load: LayoutServerLoad = ({ locals, params, url }) => {
	if (!locals.customer) redirect(303, loginHref(url, localeFromParam(params.lang)));
	return { account: locals.customer };
};
