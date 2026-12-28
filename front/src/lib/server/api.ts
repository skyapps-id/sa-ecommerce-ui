import { API_BASE_URL } from '$app/env/private';
import { createApi } from '@sa-ecommerce/api';

/** Typed API client for load functions; pass the event's fetch. */
export function serverApi(fetch: typeof globalThis.fetch) {
	return createApi({ baseUrl: API_BASE_URL, fetch });
}
