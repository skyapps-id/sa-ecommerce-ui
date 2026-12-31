import type { QueryClient } from '@tanstack/svelte-query';
import { toast } from 'svelte-sonner';
import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
import { LOGIN_PATH } from '@sa-ecommerce/ui/redirect.js';
import { session } from '@sa-ecommerce/ui/session.svelte.js';
import { goto } from '$app/navigation';

/** Ends the session and forgets what it loaded. */
export async function signOut(queryClient: QueryClient) {
	try {
		await api.admin.auth.logout();
	} catch (e) {
		toast.error(errorMessage(e));
		return;
	}
	session.admin = null;
	queryClient.clear();
	await goto(LOGIN_PATH, { replaceState: true });
}
