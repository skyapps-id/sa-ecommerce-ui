import type { Handle } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { ApiError } from '@sa-ecommerce/api';
import { localeFromPath } from '#lib/i18n/index.js';
import { customerApi } from '#lib/server/api.js';
import { mayHaveCart } from '#lib/server/cart.js';
import { clearSession, SESSION_COOKIE, setSession } from '#lib/server/session.js';

/** Public data endpoints: no session lookup, and they stay publicly cacheable. */
const PUBLIC_ENDPOINTS = ['/api/regions'];

/** Who is signed in, from the session cookie (server RFC 0006 S4). */
const session: Handle = async ({ event, resolve }) => {
	event.locals.customer = null;
	event.locals.sessionToken = null;
	if (PUBLIC_ENDPOINTS.some((p) => event.url.pathname.startsWith(p))) return resolve(event);
	event.locals.sessionToken = event.cookies.get(SESSION_COOKIE) ?? null;

	if (event.locals.sessionToken) {
		try {
			event.locals.customer = await customerApi(event).account.get();
			// The API slides the session; keep the cookie alive with it.
			setSession(event.cookies, event.locals.sessionToken);
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				clearSession(event.cookies);
				event.locals.sessionToken = null;
			}
			// Any other failure: show the page signed out, keep the cookie.
		}
	}

	const response = await resolve(event);
	// Catalog pages are publicly cacheable; a page with a shopper's name or
	// cart count in its header is not.
	response.headers.append('vary', 'cookie');
	if (mayHaveCart(event)) response.headers.set('cache-control', 'private, no-cache');
	return response;
};

/** <html lang> follows the URL's language (server RFC 0005). */
const lang: Handle = ({ event, resolve }) => {
	const lang = localeFromPath(event.url.pathname);
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};

export const handle = sequence(session, lang);
