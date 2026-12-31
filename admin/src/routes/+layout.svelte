<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import logo from '@sa-ecommerce/ui/assets/logo.svg';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '@sa-ecommerce/ui/components/ui/sonner/index.js';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import ModeToggle from '#lib/components/layout/ModeToggle.svelte';
	import MobileNav from '#lib/components/layout/MobileNav.svelte';
	import BranchPicker from '#lib/components/layout/BranchPicker.svelte';
	import LanguageMenu from '#lib/components/layout/LanguageMenu.svelte';
	import LiveOrders from '#lib/components/orders/LiveOrders.svelte';
	import AccountMenu from '#lib/components/layout/AccountMenu.svelte';
	import SessionGate from '@sa-ecommerce/ui/components/account/SessionGate.svelte';
	import { PUBLIC_DRIVER_URL } from '$app/env/public';
	import { page } from '$app/state';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import { brand, setBrand } from '@sa-ecommerce/ui/brand.svelte.js';
	import { adminName } from '#lib/brand.svelte.js';
	import NoAccess from '#lib/components/layout/NoAccess.svelte';
	import { onlyDrives } from '#lib/access.js';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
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

	/** Drivers have their own app; the session is theirs there too. */
	const drivesOnly = $derived(onlyDrives(session.admin));
	$effect(() => {
		if (drivesOnly) location.replace(PUBLIC_DRIVER_URL);
	});

	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 10_000 }
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={brand.icon || logo} />
	<link rel="apple-touch-icon" href={brand.icon || '/apple-touch-icon.png'} />
</svelte:head>

<ModeWatcher defaultMode="light" />

<QueryClientProvider client={queryClient}>
	<SessionGate>
		{#snippet login()}
			<main class="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
				<div class="flex items-center gap-1 self-end"><LanguageMenu /><ModeToggle /></div>
				<div class="flex w-full flex-1 items-center justify-center">{@render children()}</div>
			</main>
		{/snippet}
		{#if !drivesOnly}
			{#if may('order.view')}<LiveOrders />{/if}
			<div class="flex min-h-svh print:block print:min-h-0">
				<AppSidebar />
				<div class="flex min-w-0 flex-1 flex-col">
					<header
						class="group/header sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur lg:px-6 print:hidden"
					>
						<div class="lg:hidden"><MobileNav /></div>
						<span
							class="min-w-0 truncate font-semibold group-has-data-branch-picker/header:max-sm:hidden lg:hidden"
						>
							{adminName()}
						</span>
						<div class="ml-auto flex min-w-0 items-center gap-1">
							<BranchPicker /><LanguageMenu /><ModeToggle /><AccountMenu />
						</div>
					</header>
					<main
						class="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 lg:p-8 print:max-w-none print:p-0"
					>
						{#if canOpen(page.url.pathname) || page.status === 404}
							<!-- Another branch starts the page anew: its forms hold choices of the old one. -->
							{#key branch.id}{@render children()}{/key}
						{:else}
							<NoAccess />
						{/if}
					</main>
				</div>
			</div>
		{/if}
	</SessionGate>
</QueryClientProvider>

<div class="print:hidden"><Toaster richColors position="top-right" closeButton /></div>
