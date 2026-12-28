import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { createApi, errorMessage as messageIn } from '@sa-ecommerce/api';
import { locale } from './i18n/locale.svelte';

export { ApiError, fieldErrors } from '@sa-ecommerce/api';

/** User-facing text for an API error, in the admin's language. */
export function errorMessage(e: unknown): string {
	return messageIn(e, locale.current);
}

// TODO: pass getToken once the admin auth module lands.
export const api = createApi({ baseUrl: PUBLIC_API_BASE_URL });
