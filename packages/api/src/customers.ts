import type { Request } from './client';
import type { AdminCustomer, AdminCustomerRow, ListResult } from './types';

/** Shoppers with an account (server RFC 0015). */
export function adminCustomersApi(request: Request) {
	return {
		/** Newest first; q matches name, email or phone; tier takes loyalty tier ids. */
		list: (q: { q?: string; tier?: string[]; page?: number; limit?: number } = {}) =>
			request<ListResult<AdminCustomerRow>>('/v1/admin/customers', {
				query: { ...q, q: q.q || undefined }
			}),
		get: (id: string) => request<AdminCustomer>(`/v1/admin/customers/${encodeURIComponent(id)}`)
	};
}
