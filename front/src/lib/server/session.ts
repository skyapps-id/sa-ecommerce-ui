import type { Cookies } from '@sveltejs/kit';

/**
 * The customer's API session token lives in this front's own httpOnly cookie
 * and goes to the API as a bearer token (server RFC 0006 S4).
 */
export const SESSION_COOKIE = 'sa_session';

/** Matches the API's sliding SESSION_CUSTOMER_TTL (30 days). */
const MAX_AGE = 60 * 60 * 24 * 30;

// SvelteKit marks cookies Secure except on http://localhost.
export function setSession(cookies: Cookies, token: string) {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: MAX_AGE
	});
}

export function clearSession(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
