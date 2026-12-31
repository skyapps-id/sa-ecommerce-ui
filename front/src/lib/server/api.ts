import { API_BASE_URL } from '$app/env/private';
import type { RequestEvent } from '@sveltejs/kit';
import { createApi } from '@sa-ecommerce/api';

/** Typed API client for load functions; pass the event's fetch. */
export function serverApi(fetch: typeof globalThis.fetch) {
	return createApi({ baseUrl: API_BASE_URL, fetch });
}

type CustomerEvent = Pick<RequestEvent, 'fetch' | 'locals' | 'getClientAddress'>;

/**
 * An API response as it comes, for a stream the typed client cannot read.
 * It ends when the shopper's browser goes away (signal).
 */
export function customerStream(
	event: CustomerEvent,
	path: string,
	init: { headers?: Record<string, string>; signal: AbortSignal }
): Promise<Response> {
	const token = event.locals.sessionToken;
	return fetch(API_BASE_URL.replace(/\/+$/, '') + path, {
		signal: init.signal,
		headers: {
			Accept: 'text/event-stream',
			'X-Forwarded-For': clientAddress(event),
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...init.headers
		}
	});
}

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

/** Products for this shopper: the cities they ship from come nearest first. */
export const catalogApi = (event: CustomerEvent) =>
	event.locals.customer ? customerApi(event) : serverApi(event.fetch);

function clientAddress(event: CustomerEvent): string {
	try {
		return event.getClientAddress();
	} catch {
		return '';
	}
}
