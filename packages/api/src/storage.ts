import type { Request } from './client';
import type { ProviderInput, ProviderList, ProviderTest } from './types';

/** Object storage for images and copies of backups, for the Owner alone (server RFC 0026). */
export function adminStorageApi(request: Request) {
	const base = '/v1/admin/storage';
	const path = (id: string, tail = '') => `${base}/providers/${encodeURIComponent(id)}${tail}`;
	// The server tries every bucket before it answers.
	const timeoutMs = 60_000;
	return {
		providers: () => request<ProviderList>(`${base}/providers`),
		/**
		 * Saves the account and uses it from now on, instead of the one before.
		 * STORAGE_REFUSED when the account does not work; details.connection says why.
		 */
		save: (id: string, input: ProviderInput) =>
			request<ProviderList>(path(id), { method: 'PUT', body: input, timeoutMs }),
		disconnect: (id: string) => request<ProviderList>(path(id), { method: 'DELETE' }),
		/** Writes, reads and deletes a small file; saves nothing. */
		test: (id: string, input: ProviderInput) =>
			request<ProviderTest>(path(id, '/test'), { method: 'POST', body: input, timeoutMs }),
		/** New files stay on the store's own server again. */
		useServer: () => request<ProviderList>(`${base}/active`, { method: 'DELETE' })
	};
}
