import type { Request } from './client';
import type { Category, CategoryInput, CategoryListQuery, ListResult } from './types';

const enc = encodeURIComponent;

/** Storefront: active categories only. */
export function categoriesApi(request: Request) {
	return {
		list: (query?: Omit<CategoryListQuery, 'is_active'>) =>
			request<ListResult<Category>>('/v1/categories', { query }),
		getBySlug: (slug: string) => request<Category>(`/v1/categories/slug/${enc(slug)}`)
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
