import type { Request } from './client';
import type { Locale } from './locale';
import type { Banner, BannerInput, PublicBanner } from './types';

const enc = encodeURIComponent;

/** Storefront: the banners shown now, in the given language. */
export function bannersApi(request: Request) {
	return {
		list: (locale?: Locale) =>
			request<{ list: PublicBanner[] }>('/v1/banners', { query: { locale } })
	};
}

export function adminBannersApi(request: Request) {
	return {
		list: () => request<{ list: Banner[] }>('/v1/admin/banners'),
		get: (id: string) => request<Banner>(`/v1/admin/banners/${enc(id)}`),
		create: (input: BannerInput) =>
			request<Banner>('/v1/admin/banners', { method: 'POST', body: input }),
		update: (id: string, input: BannerInput) =>
			request<Banner>(`/v1/admin/banners/${enc(id)}`, { method: 'PUT', body: input }),
		/** Every banner id, in the new order. */
		reorder: (ids: string[]) =>
			request<{ list: Banner[] }>('/v1/admin/banners/reorder', { method: 'PUT', body: { ids } }),
		remove: (id: string) =>
			request<{ message: string }>(`/v1/admin/banners/${enc(id)}`, { method: 'DELETE' })
	};
}
