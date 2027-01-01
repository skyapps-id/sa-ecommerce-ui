import type { Request } from './client';
import type {
	ListResult,
	PickCustomer,
	StoreItem,
	StoreSale,
	StoreSaleInput,
	StoreSaleQuery,
	StoreSaleReturnInput,
	StoreSaleSummary
} from './types';

const enc = encodeURIComponent;

/** Sales made in a store (server RFC 0029). */
export function adminStoreSalesApi(request: Request) {
	const base = '/v1/admin/store-sales';
	const one = (id: string, action = '') => `${base}/${enc(id)}${action}`;
	return {
		list: (query?: StoreSaleQuery) => request<ListResult<StoreSaleSummary>>(base, { query }),
		get: (id: string) => request<StoreSale>(one(id)),
		/** What the warehouse has for sale, with prices and units; at most 20. */
		items: (warehouseId: string, search?: string) =>
			request<StoreItem[]>(`${base}/items`, { query: { warehouse_id: warehouseId, search } }),
		/** Everyone a sale can be for, found by name, phone or email. */
		customers: (search?: string, limit = 8) =>
			request<ListResult<PickCustomer>>(`${base}/customers`, { query: { search, limit } }),
		/** Prices a sale exactly as posting would, without saving. */
		calculate: (input: StoreSaleInput) =>
			request<StoreSale>(`${base}/calculate`, { method: 'POST', body: input }),
		create: (input: StoreSaleInput) => request<StoreSale>(base, { method: 'POST', body: input }),
		update: (id: string, input: StoreSaleInput) =>
			request<StoreSale>(one(id), { method: 'PUT', body: input }),
		post: (id: string) => request<StoreSale>(one(id, '/post'), { method: 'POST' }),
		cancel: (id: string) => request<StoreSale>(one(id, '/cancel'), { method: 'POST' }),
		void: (id: string, reason: string) =>
			request<StoreSale>(one(id, '/void'), { method: 'POST', body: { reason } }),
		/** Takes goods back and pays them out; gives the sale. */
		takeBack: (id: string, input: StoreSaleReturnInput) =>
			request<StoreSale>(one(id, '/returns'), { method: 'POST', body: input }),
		remove: (id: string) => request<{ message: string }>(one(id), { method: 'DELETE' })
	};
}
