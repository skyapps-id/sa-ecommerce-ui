import type { Request } from './client';
import type { Locale } from './locale';
import type {
	AddVouchersInput,
	Pagination,
	Promotion,
	PromotionAction,
	PromotionInput,
	PromotionListQuery,
	PromotionOrder,
	PublicPromotion,
	Voucher
} from './types';

const enc = encodeURIComponent;
type Message = { message: string };

/** Storefront: automatic promotions and the vouchers the store shows (server RFC 0018). */
export function promotionsApi(request: Request) {
	return {
		/** With product_id only those the product counts for. */
		list: (query: { product_id?: string; locale?: Locale } = {}) =>
			request<{ list: PublicPromotion[] }>('/v1/promotions', { query })
	};
}

export function adminPromotionsApi(request: Request) {
	const base = '/v1/admin/promotions';
	return {
		list: (query: PromotionListQuery = {}) =>
			request<{ list: Promotion[]; pagination: Pagination }>(base, {
				query: { ...query, state: query.state?.join(','), kind: query.kind?.join(',') }
			}),
		get: (id: string) => request<Promotion>(`${base}/${enc(id)}`),
		create: (input: PromotionInput) => request<Promotion>(base, { method: 'POST', body: input }),
		update: (id: string, input: PromotionInput) =>
			request<Promotion>(`${base}/${enc(id)}`, { method: 'PUT', body: input }),
		remove: (id: string) => request<Message>(`${base}/${enc(id)}`, { method: 'DELETE' }),
		setStatus: (id: string, action: PromotionAction) =>
			request<Promotion>(`${base}/${enc(id)}/status`, { method: 'POST', body: { action } }),
		orders: (id: string, query: { page?: number; limit?: number } = {}) =>
			request<{ list: PromotionOrder[]; pagination: Pagination }>(`${base}/${enc(id)}/orders`, {
				query
			}),
		vouchers: {
			list: (id: string, query: { q?: string; page?: number; limit?: number } = {}) =>
				request<{ list: Voucher[]; pagination: Pagination }>(`${base}/${enc(id)}/vouchers`, {
					query
				}),
			/** One code, or count random ones. */
			add: (id: string, input: AddVouchersInput) =>
				request<{ added: number }>(`${base}/${enc(id)}/vouchers`, { method: 'POST', body: input }),
			update: (
				id: string,
				voucherId: string,
				input: { usage_limit: number | null; is_active: boolean }
			) =>
				request<Voucher>(`${base}/${enc(id)}/vouchers/${enc(voucherId)}`, {
					method: 'PUT',
					body: input
				}),
			remove: (id: string, voucherId: string) =>
				request<Message>(`${base}/${enc(id)}/vouchers/${enc(voucherId)}`, { method: 'DELETE' })
		}
	};
}
