import type { Request } from './client';
import type { Locale } from './locale';
import type {
	Category,
	CategoryInput,
	CategoryListQuery,
	ListResult,
	PublicCategory
} from './types';

const enc = encodeURIComponent;

/** Storefront: active categories only, in the given language. */
export function categoriesApi(request: Request) {
	return {
		list: (query?: Omit<CategoryListQuery, 'is_active'> & { locale?: Locale }) =>
			request<ListResult<PublicCategory>>('/v1/categories', { query }),
		/** The slug may be in any language; compare it with slugs[locale] to redirect. */
		getBySlug: (slug: string, locale?: Locale) =>
			request<PublicCategory>(`/v1/categories/slug/${enc(slug)}`, { query: { locale } })
	};
}

export function adminCategoriesApi(request: Request) {
	return {
		list: (query?: CategoryListQuery) =>
			request<ListResult<Category>>('/v1/admin/categories', { query }),
		get: (id: string) => request<Category>(`/v1/admin/categories/${enc(id)}`),
		create: (input: CategoryInput) =>
			request<Category>('/v1/admin/categories', { method: 'POST', body: input }),
		update: (id: string, input: CategoryInput) =>
			request<Category>(`/v1/admin/categories/${enc(id)}`, { method: 'PUT', body: input }),
		remove: (id: string) =>
			request<{ message: string }>(`/v1/admin/categories/${enc(id)}`, { method: 'DELETE' })
	};
}
