<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { api, ApiError, errorMessage } from '#lib/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { LOGIN_PATH, safeRedirect } from '#lib/redirect.js';
	import { session } from '#lib/session.svelte.js';

	interface Props {
		/** Around the login page. */
		login: Snippet;
		/** Everything else, once signed in. */
		children: Snippet;
	}

	let { login, children }: Props = $props();
	const m = $derived(t());
	const onLogin = $derived(page.url.pathname === LOGIN_PATH);

	// Ask the API who we are once per page while signed out: other pages need
	// the session (a 401 sends us to the login page, api.ts); the login page
	// checks quietly so someone who is still signed in moves on.
	let checking = $state(false);
	let checkError = $state('');
	let checkedFor = $state<string | null>(null);

	async function checkSession() {
		checking = true;
		checkError = '';
		try {
			session.admin = await api.admin.auth.me();
		} catch (e) {
			if (!(e instanceof ApiError && e.code === 'UNAUTHORIZED')) checkError = errorMessage(e);
		} finally {
			checking = false;
		}
	}

	$effect(() => {
		const path = page.url.pathname;
		if (session.admin || checking || checkError || checkedFor === path) return;
		checkedFor = path;
		void checkSession();
	});

	// The server applies a new role at once; the screens follow within a minute.
	let refreshedAt = Date.now();
	afterNavigate(async () => {
		if (!session.admin || Date.now() - refreshedAt < 60_000) return;
		refreshedAt = Date.now();
		try {
			const admin = await api.admin.auth.me();
			if (session.admin) session.admin = admin;
		} catch {
			// A session that ended is handled by api.ts.
		}
	});

	function retry() {
		checkError = '';
		checkedFor = null;
	}

	// Signed in on the login page (just now, or already): go where the login
	// URL asked, or home.
	$effect(() => {
		if (onLogin && session.admin) {
			void goto(safeRedirect(page.url.searchParams.get('redirect')), { replaceState: true });
		}
	});
</script>

{#if onLogin}
	{@render login()}
{:else if !session.admin}
	<main
		class="flex min-h-svh flex-col items-center justify-center gap-3 p-4"
		aria-busy={!checkError}
	>
		{#if checkError}
			<p role="alert" class="text-sm text-destructive">{m.auth.loadFailed} {checkError}</p>
			<Button variant="outline" onclick={retry}>{m.common.retry}</Button>
		{:else}
			<p class="text-sm text-muted-foreground" role="status">{m.auth.checking}</p>
		{/if}
	</main>
{:else}
	{@render children()}
{/if}
