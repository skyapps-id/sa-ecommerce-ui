import { ApiError } from '@sa-ecommerce/api';
import { customerApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

/** Opening the link from the email is the proof; opening it twice is fine. */
export const load: PageServerLoad = async (event) => {
	event.setHeaders({ 'referrer-policy': 'no-referrer' });
	const token = event.url.searchParams.get('token');
	if (!token) return { verified: false };
	try {
		await customerApi(event).auth.verifyEmail(token);
	} catch (e) {
		if (e instanceof ApiError && e.status < 500) return { verified: false };
		throw e;
	}
	return { verified: true };
};
