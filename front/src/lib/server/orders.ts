import { redirect } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';

/**
 * A guest opens an order with the access token the API gave at checkout
 * (X-Order-Token, server RFC 0004 §4). The tokens live in this front's own
 * httpOnly cookie, newest first, so the shopper's recent orders open from
 * this browser. Signed-in shoppers do not need them, but keeping them is harmless.
 */
export const ORDERS_COOKIE = 'sa_orders';
/** Recent orders kept; each entry is ~80 bytes, well under the 4 KB cookie limit. */
const KEEP = 10;
const MAX_AGE = 60 * 60 * 24 * 90;
const ORDER_NO = /^[A-Z0-9-]{1,40}$/;
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;

function entries(cookies: Cookies): [string, string][] {
	const raw = cookies.get(ORDERS_COOKIE) ?? '';
	return raw
		.split('|')
		.map((e) => e.split(':') as [string, string])
		.filter(([no, token]) => ORDER_NO.test(no ?? '') && TOKEN.test(token ?? ''));
}

export function orderToken(cookies: Cookies, orderNo: string): string | null {
	return entries(cookies).find(([no]) => no === orderNo)?.[1] ?? null;
}

/** The orders of one checkout; they share its token. */
export function rememberOrders(cookies: Cookies, orderNos: string[], token: string) {
	const made = orderNos.filter((no) => ORDER_NO.test(no));
	if (!made.length || !TOKEN.test(token)) return;
	const rest = entries(cookies).filter(([no]) => !made.includes(no));
	const value = [...made.map((no) => [no, token]), ...rest]
		.slice(0, KEEP)
		.map((e) => e.join(':'))
		.join('|');
	cookies.set(ORDERS_COOKIE, value, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: MAX_AGE
	});
}

/**
 * Sends the shopper to the payment page the API returned: another site, so
 * the redirect must say it is external. Only http(s) URLs are followed.
 */
export function toPayment(url: string, fallback: string): never {
	let target = fallback;
	try {
		const u = new URL(url);
		if (u.protocol === 'https:' || u.protocol === 'http:') target = u.href;
	} catch {
		// Not a URL: the order page lets the shopper pay again.
	}
	redirect(303, target, { external: true });
}
