import { goto } from '$app/navigation';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { createApi, errorMessage as messageIn, type Api } from '@sa-ecommerce/api';
import { locale } from './i18n/locale.svelte';
import { loginHref } from './redirect';
import { session } from './session.svelte';

export { ApiError, fieldErrors } from '@sa-ecommerce/api';

/** User-facing text for an API error, in the user's language. */
export function errorMessage(e: unknown): string {
	return messageIn(e, locale.current);
}

/** Back to the login page when the session ends, returning here afterwards. */
function signedOut() {
	session.admin = null;
	const href = loginHref(new URL(window.location.href));
	if (window.location.pathname !== '/login') void goto(href);
}

// The session cookie is httpOnly and scoped to /v1/admin on the API origin.
const client = (branchId = ''): Api =>
	createApi({
		baseUrl: PUBLIC_API_BASE_URL,
		credentials: 'include',
		getHeaders: (): Record<string, string> => (branchId ? { 'X-Branch-ID': branchId } : {}),
		onUnauthorized: signedOut
	});

/** Answers for every branch the user reaches (server RFC 0027 §6). */
export const api = client();

const clients = new Map<string, Api>();

/** Answers for one branch; without one it is `api`. */
export function apiIn(id?: string): Api {
	if (!id) return api;
	let c = clients.get(id);
	if (!c) clients.set(id, (c = client(id)));
	return c;
}
