import type { Request } from './client';
import type { Category, CategoryInput, CategoryListQuery, ListResult } from './types';

export function categoriesApi(request: Request) {
	return {
		list: (query?: CategoryListQuery) => request<ListResult<Category>>('/v1/categories', { query }),
		get: (id: string) => request<Category>(`/v1/categories/${encodeURIComponent(id)}`),
		create: (input: CategoryInput) =>
			request<Category>('/v1/categories', { method: 'POST', body: input }),
		update: (id: string, input: CategoryInput) =>
			request<Category>(`/v1/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: input }),
		remove: (id: string) =>
			request<{ message: string }>(`/v1/categories/${encodeURIComponent(id)}`, { method: 'DELETE' })
	};
}
