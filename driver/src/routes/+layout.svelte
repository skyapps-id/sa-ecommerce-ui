<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { ModeWatcher } from 'mode-watcher';
	import { api } from '@sa-ecommerce/ui/api.js';
	import favicon from '@sa-ecommerce/ui/assets/favicon.svg';
	import { brand, setBrand } from '@sa-ecommerce/ui/brand.svelte.js';
	import SessionGate from '@sa-ecommerce/ui/components/account/SessionGate.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Toaster } from '@sa-ecommerce/ui/components/ui/sonner/index.js';
	import { locale } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { may } from '@sa-ecommerce/ui/session.svelte.js';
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
	<link rel="icon" href={brand.icon || favicon} />
</svelte:head>

<ModeWatcher defaultMode="light" />

<QueryClientProvider client={queryClient}>
	<SessionGate>
		{#snippet login()}
			<main class="flex min-h-svh items-center justify-center p-4">{@render children()}</main>
		{/snippet}
		{#if may('delivery.drive')}
			<main
				class="three-sizes mx-auto w-full max-w-lg space-y-4 p-4 pt-[max(1rem,env(safe-area-inset-top))]"
			>
				{@render children()}
			</main>
		{:else}
			<main
				class="three-sizes flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center"
			>
				<h1 class="text-base font-semibold">{m.notDriver}</h1>
				<p class="max-w-sm text-note text-muted-foreground">{m.notDriverText}</p>
				<Button variant="outline" class="h-12" onclick={() => signOut(queryClient)}>
					{m.otherAccount}
				</Button>
			</main>
		{/if}
	</SessionGate>
</QueryClientProvider>

<Toaster richColors position="top-center" closeButton />
