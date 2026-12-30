import type { Cookies, RequestEvent } from '@sveltejs/kit';
import type { Cart, Locale } from '@sa-ecommerce/api';
import { customerApi } from './api';

/**
 * A guest's cart token lives in this front's own httpOnly cookie and goes to
 * the API as X-Cart-Token (server RFC 0004 §3). Once the shopper is signed in
 * the API merges that cart into the account's, and the cookie is dropped.
 */
export const CART_COOKIE = 'sa_cart';
/** Pieces in the cart, for the header badge without an API call per page. */
export const CART_COUNT_COOKIE = 'sa_cart_count';

/** The API's guest cart TTL (30 days), sliding with every change. */
const MAX_AGE = 60 * 60 * 24 * 30;
const options = { path: '/', httpOnly: true, sameSite: 'lax', maxAge: MAX_AGE } as const;

type CartEvent = Pick<RequestEvent, 'fetch' | 'locals' | 'getClientAddress' | 'cookies'>;

export function cartToken(cookies: Cookies): string | null {
	return cookies.get(CART_COOKIE) ?? null;
}

/** The cart count the header shows; null when it has to be fetched. */
export function cartCount(cookies: Cookies): number | null {
	const v = cookies.get(CART_COUNT_COOKIE);
	if (v === undefined) return null;
	const n = Number(v);
	return Number.isInteger(n) && n >= 0 ? n : null;
}

/** Forget the cached count, e.g. after sign-in so the merged cart is counted. */
export function forgetCartCount(cookies: Cookies) {
	cookies.delete(CART_COUNT_COOKIE, { path: '/' });
}

/** Keeps what a cart response says: a new token, the count, a merged guest cart. */
export function remember(event: CartEvent, cart: Cart) {
	if (event.locals.sessionToken) {
		event.cookies.delete(CART_COOKIE, { path: '/' });
	} else if (cart.token) {
		event.cookies.set(CART_COOKIE, cart.token, options);
	} else if (cartToken(event.cookies)) {
		// Slide the cookie with the cart's own expiry.
		event.cookies.set(CART_COOKIE, cartToken(event.cookies)!, options);
	}
	event.cookies.set(CART_COUNT_COOKIE, String(cart.item_count), options);
}

/** The cart API for this shopper: session (if any) and cart token. */
export function cartApi(event: CartEvent, locale: Locale) {
	const api = customerApi(event).carts;
	const token = () => cartToken(event.cookies);
	const keep = (cart: Cart) => {
		remember(event, cart);
		return cart;
	};
	return {
		current: async () => keep(await api.current(token(), locale)),
		add: async (variantId: string, quantity: number) =>
			keep(await api.add({ variant_id: variantId, quantity }, token(), locale)),
		setQuantity: async (variantId: string, quantity: number) =>
			keep(await api.setQuantity(variantId, quantity, token(), locale)),
		setNote: async (variantId: string, note: string) =>
			keep(await api.setNote(variantId, note, token(), locale)),
		remove: async (variantId: string) => keep(await api.remove(variantId, token(), locale))
	};
}

/** Whether this shopper has a cart to count at all, signed in or not. */
export function mayHaveCart(event: Pick<RequestEvent, 'cookies' | 'locals'>): boolean {
	return !!event.locals.sessionToken || !!cartToken(event.cookies);
}
