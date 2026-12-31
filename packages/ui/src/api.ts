import { goto } from '$app/navigation';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { createApi, errorMessage as messageIn } from '@sa-ecommerce/api';
import { branch } from './branch.svelte';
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
export const api = createApi({
	baseUrl: PUBLIC_API_BASE_URL,
	credentials: 'include',
	getHeaders: (): Record<string, string> => (branch.id ? { 'X-Branch-ID': branch.id } : {}),
	onUnauthorized: signedOut
});
