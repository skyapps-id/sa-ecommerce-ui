import type { Request } from './client';
import type { Locale } from './locale';
import type {
	ListResult,
	Product,
	ProductInput,
	ProductListQuery,
	ProductSummary,
	PublicProduct,
	PublicProductListQuery,
	PublicProductSummary
} from './types';

const enc = encodeURIComponent;

/** Storefront: products the shop may show. */
export function productsApi(request: Request) {
	return {
		list: (query?: PublicProductListQuery) =>
			request<ListResult<PublicProductSummary>>('/v1/products', { query }),
		/** The slug may be in any language; compare it with slugs[locale] to redirect. */
		getBySlug: (slug: string, locale?: Locale) =>
			request<PublicProduct>(`/v1/products/slug/${enc(slug)}`, { query: { locale } }),
		/** Up to ten products like this one, the closest first. */
		related: (id: string, locale?: Locale) =>
			request<ListResult<PublicProductSummary>>(`/v1/products/${enc(id)}/related`, {
				query: { locale }
			})
	};
}

export function adminProductsApi(request: Request) {
	return {
		list: (query?: ProductListQuery) =>
			request<ListResult<ProductSummary>>('/v1/admin/products', { query }),
		get: (id: string) => request<Product>(`/v1/admin/products/${enc(id)}`),
		create: (input: ProductInput) =>
			request<Product>('/v1/admin/products', { method: 'POST', body: input }),
		update: (id: string, input: ProductInput) =>
			request<Product>(`/v1/admin/products/${enc(id)}`, { method: 'PUT', body: input }),
		remove: (id: string) =>
			request<{ message: string }>(`/v1/admin/products/${enc(id)}`, { method: 'DELETE' }),
		/** Sells them only in the online shops they link to, or on the website too. */
		setShopOnly: (ids: string[], shopOnly: boolean) =>
			request<{ without_link: string[] }>('/v1/admin/products/shop-only', {
				method: 'PUT',
				body: { ids, shop_only: shopOnly }
			})
	};
}

export function adminUploadsApi(request: Request) {
	return {
		/** JPEG, PNG or WebP up to 5 MB; returns the public URL. */
		image: (file: Blob) => {
			const body = new FormData();
			body.append('file', file);
			return request<{ url: string }>('/v1/admin/uploads/images', { method: 'POST', body });
		}
	};
}
