import type { LayoutServerLoad } from './$types';

/** Only what the header needs about the shopper. */
export const load: LayoutServerLoad = ({ locals }) => ({
	customer: locals.customer ? { name: locals.customer.name } : null
});
