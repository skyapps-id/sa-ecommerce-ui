/** Where the login page sends the admin afterwards (server RFC 0006). */
export const LOGIN_PATH = '/login';

/** The login URL that returns to `from` after signing in. */
export function loginHref(from: URL): string {
	if (from.pathname === LOGIN_PATH) return LOGIN_PATH;
	const back = from.pathname + from.search;
	return back === '/' ? LOGIN_PATH : `${LOGIN_PATH}?redirect=${encodeURIComponent(back)}`;
}

/**
 * The redirect target from the login URL, limited to paths inside the admin so
 * the parameter cannot send the admin to another site.
 */
export function safeRedirect(target: string | null): string {
	if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
		return '/';
	}
	if (target === LOGIN_PATH || target.startsWith(`${LOGIN_PATH}?`)) return '/';
	return target;
}
