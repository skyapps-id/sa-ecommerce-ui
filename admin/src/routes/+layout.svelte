<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import ModeToggle from '#lib/components/layout/ModeToggle.svelte';
	import MobileNav from '#lib/components/layout/MobileNav.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 10_000 }
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<ModeWatcher defaultMode="light" />

<QueryClientProvider client={queryClient}>
	<div class="flex min-h-svh">
		<AppSidebar />
		<div class="flex min-w-0 flex-1 flex-col">
			<header
				class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur"
			>
				<div class="lg:hidden"><MobileNav /></div>
				<span class="font-semibold lg:hidden">SA Store Admin</span>
				<div class="ml-auto"><ModeToggle /></div>
			</header>
			<main class="flex-1 space-y-6 p-4 lg:p-6">
				{@render children()}
			</main>
		</div>
	</div>
</QueryClientProvider>

<Toaster richColors position="top-right" closeButton />
