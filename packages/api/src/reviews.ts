import type { Request } from './client';
import type {
	AdminReview,
	AdminReviewListQuery,
	ListResult,
	PublicReview,
	ReviewListQuery
} from './types';

const enc = encodeURIComponent;

/** Product reviews (server RFC 0016); shoppers write them through orders.review. */
export function reviewsApi(request: Request) {
	return {
		/** Visible reviews of a product; empty while the store has them switched off. */
		list: (productId: string, query?: ReviewListQuery) =>
			request<ListResult<PublicReview>>(`/v1/products/${enc(productId)}/reviews`, { query })
	};
}

export function adminReviewsApi(request: Request) {
	return {
		/** q matches product, author, comment or order number. */
		list: (query: AdminReviewListQuery = {}) =>
			request<ListResult<AdminReview>>('/v1/admin/reviews', {
				query: { ...query, q: query.q || undefined }
			}),
		setHidden: (id: string, hidden: boolean) =>
			request<AdminReview>(`/v1/admin/reviews/${enc(id)}/visibility`, {
				method: 'PUT',
				body: { hidden }
			}),
		/** An empty reply takes the answer away. */
		reply: (id: string, reply: string) =>
			request<AdminReview>(`/v1/admin/reviews/${enc(id)}/reply`, { method: 'PUT', body: { reply } })
	};
}
