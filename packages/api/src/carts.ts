import type { Request } from './client';
import type { Locale } from './locale';
import type { Cart, CartAddInput } from './types';

const enc = encodeURIComponent;

/**
 * The shopper's cart (server RFC 0004 §3), called by the front server only. A
 * guest passes the cart token it keeps in its httpOnly cookie; a signed-in
 * customer's client also sends the session (getToken), which merges the guest
 * cart into the account's. Keep the token a response returns.
 */
export function cartsApi(request: Request) {
	const headers = (token?: string | null) => (token ? { 'X-Cart-Token': token } : undefined);
	return {
		current: (token?: string | null, locale?: Locale) =>
			request<Cart>('/v1/carts/current', { headers: headers(token), query: { locale } }),
		add: (input: CartAddInput, token?: string | null, locale?: Locale) =>
			request<Cart>('/v1/carts/current/items', {
				method: 'POST',
				body: input,
				headers: headers(token),
				query: { locale }
			}),
		/** 0 removes the item. */
		setQuantity: (variantId: string, quantity: number, token?: string | null, locale?: Locale) =>
			request<Cart>(`/v1/carts/current/items/${enc(variantId)}`, {
				method: 'PUT',
				body: { quantity },
				headers: headers(token),
				query: { locale }
			}),
		/** What the shopper asks of the product; empty removes it. */
		setNote: (variantId: string, note: string, token?: string | null, locale?: Locale) =>
			request<Cart>(`/v1/carts/current/items/${enc(variantId)}/note`, {
				method: 'PUT',
				body: { note },
				headers: headers(token),
				query: { locale }
			}),
		remove: (variantId: string, token?: string | null, locale?: Locale) =>
			request<Cart>(`/v1/carts/current/items/${enc(variantId)}`, {
				method: 'DELETE',
				headers: headers(token),
				query: { locale }
			})
	};
}
