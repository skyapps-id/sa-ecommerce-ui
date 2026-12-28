import type { Request } from './client';
import type { Locale } from './locale';
import type {
	FlashSale,
	FlashSaleInput,
	FlashSaleList,
	FlashVariant,
	PublicFlashSale
} from './types';

const enc = encodeURIComponent;

/** Storefront: the running session, else the next within a day; null when none. */
export function flashSalesApi(request: Request) {
	return {
		current: (locale?: Locale) =>
			request<{ flash_sale: PublicFlashSale | null }>('/v1/flash-sales/current', {
				query: { locale }
			})
	};
}

export function adminFlashSalesApi(request: Request) {
	return {
		list: () => request<FlashSaleList>('/v1/admin/flash-sales'),
		get: (id: string) => request<FlashSale>(`/v1/admin/flash-sales/${enc(id)}`),
		create: (input: FlashSaleInput) =>
			request<FlashSale>('/v1/admin/flash-sales', { method: 'POST', body: input }),
		update: (id: string, input: FlashSaleInput) =>
			request<FlashSale>(`/v1/admin/flash-sales/${enc(id)}`, { method: 'PUT', body: input }),
		remove: (id: string) =>
			request<{ message: string }>(`/v1/admin/flash-sales/${enc(id)}`, { method: 'DELETE' }),
		/** Variants by product name or SKU, at most 20. */
		variants: (q: string) =>
			request<{ list: FlashVariant[] }>('/v1/admin/variants', { query: { q } })
	};
}
