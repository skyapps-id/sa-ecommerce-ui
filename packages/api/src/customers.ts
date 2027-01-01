import type { Request } from './client';
import type {
	AdminCustomer,
	AdminCustomerRow,
	CustomerInput,
	ListResult,
	StoreCustomer
} from './types';

/** Customers online and in the stores (server RFC 0015). */
export function adminCustomersApi(request: Request) {
	return {
		/** Newest first; q matches name, email or phone; tier takes loyalty tier ids. */
		list: (q: { q?: string; tier?: string[]; page?: number; limit?: number } = {}) =>
			request<ListResult<AdminCustomerRow>>('/v1/admin/customers', {
				query: { ...q, q: q.q || undefined }
			}),
		get: (id: string) => request<AdminCustomer>(`/v1/admin/customers/${encodeURIComponent(id)}`),
		/** CUSTOMER_EXISTS names who has the phone or email already. */
		create: (input: CustomerInput) =>
			request<StoreCustomer>('/v1/admin/customers', { method: 'POST', body: input }),
		update: (id: string, input: CustomerInput) =>
			request<StoreCustomer>(`/v1/admin/customers/${encodeURIComponent(id)}`, {
				method: 'PUT',
				body: input
			})
	};
}
