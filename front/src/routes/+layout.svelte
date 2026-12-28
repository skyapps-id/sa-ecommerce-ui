<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// SSR sets <html lang>; keep it right after client-side language switches.
	$effect(() => {
		document.documentElement.lang = currentLocale();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a
	href="#content"
	class="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
>
	{t().nav.skipToContent}
</a>

<div class="flex min-h-dvh flex-col">
	<SiteHeader />
	<main id="content" class="flex-1">
		{@render children()}
	</main>
	<SiteFooter />
</div>
