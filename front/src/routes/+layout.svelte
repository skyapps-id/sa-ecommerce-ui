<script lang="ts">
	import './layout.css';
	import { FONT_FACES, PRELOAD_FONTS } from '#lib/fonts.js';
	import { deriveSurface, deriveTheme } from '@sa-ecommerce/api';
	import SiteHeader from '#lib/components/layout/SiteHeader.svelte';
	import SiteFooter from '#lib/components/layout/SiteFooter.svelte';
	import { letterIcon, surfaceStyle, themeCss } from '#lib/theme.js';
	import { currentLocale, store, t } from '#lib/i18n/page.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const theme = $derived(deriveTheme(store().theme_color));
	const header = $derived(deriveSurface(store().header_color, theme));
	const footer = $derived(deriveSurface(store().footer_color, theme));

	// SSR sets <html lang>; keep it right after client-side language switches.
	$effect(() => {
		document.documentElement.lang = currentLocale();
	});
</script>

<svelte:head>
	{#each PRELOAD_FONTS as url (url)}
		<link rel="preload" href={url} as="font" type="font/woff2" crossorigin="anonymous" />
	{/each}
	<!-- Our own constant (lib/fonts.ts), no outside text. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<style>${FONT_FACES}</style>`}
	<!-- Only #rrggbb values computed by deriveTheme and deriveSurface. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<style>${themeCss(theme, header)}</style>`}
	<meta name="theme-color" content={header?.background ?? theme.primary} />
	<link rel="icon" href={store().icon_url || letterIcon(store().name, theme)} />
	{#if store().icon_url}<link rel="apple-touch-icon" href={store().icon_url} />{/if}
	{#if store().seo.google_verification}
		<meta name="google-site-verification" content={store().seo.google_verification} />
	{/if}
</svelte:head>

<a
	href="#content"
	class="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
>
	{t().nav.skipToContent}
</a>

<div class="flex min-h-dvh flex-col">
	<div class="contents print:hidden"><SiteHeader surface={surfaceStyle(header)} /></div>
	<main id="content" class="flex-1">
		{@render children()}
	</main>
	<div class="contents print:hidden"><SiteFooter surface={surfaceStyle(footer)} /></div>
</div>
