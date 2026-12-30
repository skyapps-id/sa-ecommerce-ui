<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import favicon from '#lib/assets/favicon.svg';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import ModeToggle from '#lib/components/layout/ModeToggle.svelte';
	import MobileNav from '#lib/components/layout/MobileNav.svelte';
	import LanguageMenu from '#lib/components/layout/LanguageMenu.svelte';
	import LiveOrders from '#lib/components/orders/LiveOrders.svelte';
	import AccountMenu from '#lib/components/layout/AccountMenu.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { api, ApiError, errorMessage } from '#lib/api.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { LOGIN_PATH, safeRedirect } from '#lib/redirect.js';
	import { adminName, brand, setBrand } from '#lib/brand.svelte.js';
	import NoAccess from '#lib/components/layout/NoAccess.svelte';
	import { onlyDrives } from '#lib/access.js';
	import { canOpen, may, session } from '#lib/session.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		document.documentElement.lang = locale.current;
	});

	// The store's own name and icon; without them the dashboard still works.
	onMount(async () => {
		try {
			setBrand(await api.store.get());
		} catch {
			// Keep the neutral name.
		}
	});

	const onLogin = $derived(page.url.pathname === LOGIN_PATH);
	/** The driver's own screens: made for a phone, without the dashboard around them. */
	const driving = $derived(/^\/driver(\/|$)/.test(page.url.pathname));
	const drivesOnly = $derived(onlyDrives(session.admin));
	$effect(() => {
		if (drivesOnly && page.url.pathname === '/') void goto('/driver', { replaceState: true });
	});

	// Ask the API who we are once per page while signed out: other pages need
	// the session (a 401 sends us to the login page, lib/api.ts); the login
	// page checks quietly so an admin who is still signed in moves on.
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

	// The server applies a new role at once; the menus follow within a minute.
	let refreshedAt = Date.now();
	afterNavigate(async () => {
		if (!session.admin || Date.now() - refreshedAt < 60_000) return;
		refreshedAt = Date.now();
		try {
			const admin = await api.admin.auth.me();
			if (session.admin) session.admin = admin;
		} catch {
			// A session that ended is handled by lib/api.ts.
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

	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 10_000 }
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={brand.icon || favicon} />
</svelte:head>

<ModeWatcher defaultMode="light" />

<QueryClientProvider client={queryClient}>
	{#if onLogin}
		<main class="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
			<div class="flex items-center gap-1 self-end"><LanguageMenu /><ModeToggle /></div>
			<div class="flex w-full flex-1 items-center justify-center">{@render children()}</div>
		</main>
	{:else if !session.admin}
		<main
			class="flex min-h-svh flex-col items-center justify-center gap-3 p-4"
			aria-busy={!checkError}
		>
			{#if checkError}
				<p role="alert" class="text-sm text-destructive">{t().auth.loadFailed} {checkError}</p>
				<Button variant="outline" onclick={retry}>{t().common.retry}</Button>
			{:else}
				<p class="text-sm text-muted-foreground" role="status">{t().auth.checking}</p>
			{/if}
		</main>
	{:else if driving && canOpen(page.url.pathname)}
		<header
			class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur"
		>
			<a href="/driver" class="min-w-0 truncate font-semibold">{brand.name || adminName()}</a>
			<div class="ml-auto flex items-center gap-1">
				{#if !drivesOnly}
					<Button href="/" variant="ghost" size="sm">{t().delivery.drive.dashboard}</Button>
				{/if}
				<LanguageMenu /><ModeToggle /><AccountMenu />
			</div>
		</header>
		<main class="three-sizes mx-auto w-full max-w-lg space-y-4 p-4">{@render children()}</main>
	{:else}
		{#if may('order.view')}<LiveOrders />{/if}
		<div class="flex min-h-svh print:block print:min-h-0">
			<AppSidebar />
			<div class="flex min-w-0 flex-1 flex-col">
				<header
					class="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur lg:px-6 print:hidden"
				>
					<div class="lg:hidden"><MobileNav /></div>
					<span class="min-w-0 truncate font-semibold lg:hidden">{adminName()}</span>
					<div class="ml-auto flex items-center gap-1">
						<LanguageMenu /><ModeToggle /><AccountMenu />
					</div>
				</header>
				<main
					class="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 lg:p-8 print:max-w-none print:p-0"
				>
					{#if canOpen(page.url.pathname) || page.status === 404}
						{@render children()}
					{:else}
						<NoAccess />
					{/if}
				</main>
			</div>
		</div>
	{/if}
</QueryClientProvider>

<div class="print:hidden"><Toaster richColors position="top-right" closeButton /></div>
