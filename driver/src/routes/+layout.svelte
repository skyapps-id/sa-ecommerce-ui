<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { ModeWatcher } from 'mode-watcher';
	import { api } from '@sa-ecommerce/ui/api.js';
	import logo from '@sa-ecommerce/ui/assets/logo.svg';
	import { brand, setBrand } from '@sa-ecommerce/ui/brand.svelte.js';
	import SessionGate from '@sa-ecommerce/ui/components/account/SessionGate.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Toaster } from '@sa-ecommerce/ui/components/ui/sonner/index.js';
	import { locale } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { may } from '@sa-ecommerce/ui/session.svelte.js';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';
	import { signOut } from '#lib/sign-out.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const m = $derived(own());

	$effect(() => {
		document.documentElement.lang = locale.current;
	});

	// The store's own name and icon; without them the app still works.
	onMount(async () => {
		try {
			setBrand(await api.store.get());
		} catch {
			// Keep the neutral name.
		}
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
		{#snippet login()}{@render children()}{/snippet}
		{#if may('delivery.drive')}
			{@render children()}
		{:else}
			<main
				class="three-sizes mx-auto flex min-h-svh max-w-sm flex-col items-center justify-center gap-6 p-6 text-center"
			>
				<Vehicle />
				<div>
					<h1 class="text-base font-bold">{m.notDriver}</h1>
					<p class="mt-1 text-base text-muted-foreground">{m.notDriverText}</p>
				</div>
				<Button class="h-12 w-full" onclick={() => signOut(queryClient)}>{m.otherAccount}</Button>
			</main>
		{/if}
	</SessionGate>
</QueryClientProvider>

<Toaster richColors position="top-center" closeButton />
