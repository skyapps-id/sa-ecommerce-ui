import { API_BASE_URL } from '$app/env/private';
import type { RequestEvent } from '@sveltejs/kit';
import { createApi } from '@sa-ecommerce/api';

/** Typed API client for load functions; pass the event's fetch. */
export function serverApi(fetch: typeof globalThis.fetch) {
	return createApi({ baseUrl: API_BASE_URL, fetch });
}

type CustomerEvent = Pick<RequestEvent, 'fetch' | 'locals' | 'getClientAddress'>;

/**
 * Client for sign-in and account calls: sends the session token, and the
 * shopper's address so the API's login limits count shoppers, not this server.
 */
export function customerApi(event: CustomerEvent) {
	return createApi({
		baseUrl: API_BASE_URL,
		fetch: event.fetch,
		getToken: () => event.locals.sessionToken,
		headers: { 'X-Forwarded-For': clientAddress(event) }
	});
}

function clientAddress(event: CustomerEvent): string {
	try {
		return event.getClientAddress();
	} catch {
		return '';
	}
}
