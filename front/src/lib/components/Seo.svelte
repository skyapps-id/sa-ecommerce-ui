<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { DEFAULT_LOCALE, LOCALES } from '@sa-ecommerce/api';
	import { OG_LOCALE } from '#lib/i18n/index.js';
	import { currentAlternates, currentLocale, store } from '#lib/i18n/page.js';
	import { homeTitle } from '#lib/store.js';

	interface Props {
		/** Page title without the store name; omit on the home page. */
		title?: string;
		description?: string;
		/** Absolute or site-relative image for social cards. */
		image?: string;
		type?: 'website' | 'product';
		noindex?: boolean;
		/** schema.org objects, rendered as JSON-LD. */
		jsonLd?: Record<string, unknown>[];
	}

	let {
		title,
		description,
		image,
		type = 'website',
		noindex = false,
		jsonLd = []
	}: Props = $props();

	const locale = $derived(currentLocale());
	const s = $derived(store());
	const fullTitle = $derived(title ? `${title} | ${s.name}` : homeTitle(s));
	const desc = $derived(description || s.seo.description || s.description || s.tagline);
	// Every language version links to all of them (hreflang); x-default is Indonesian.
	const alternates = $derived(currentAlternates());
	const canonical = $derived(`${PUBLIC_SITE_URL}${alternates[locale]}`);
	const card = $derived(image || s.seo.image_url);
	const imageUrl = $derived(card && !card.startsWith('http') ? `${PUBLIC_SITE_URL}${card}` : card);
	const hidden = $derived(noindex || s.seo.hidden);
	// "<" is escaped so a product name can never close the script tag.
	const ldJson = $derived(
		jsonLd.map((d) =>
			JSON.stringify({ '@context': 'https://schema.org', ...d }).replace(/</g, '\\u003c')
		)
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	{#if desc}<meta name="description" content={desc} />{/if}
	<link rel="canonical" href={canonical} />
	{#if hidden}
		<meta name="robots" content="noindex, nofollow" />
	{:else}
		{#each LOCALES as l (l)}
			<link rel="alternate" hreflang={l} href="{PUBLIC_SITE_URL}{alternates[l]}" />
		{/each}
		<link
			rel="alternate"
			hreflang="x-default"
			href="{PUBLIC_SITE_URL}{alternates[DEFAULT_LOCALE]}"
		/>
	{/if}

	<meta property="og:site_name" content={s.name} />
	<meta property="og:locale" content={OG_LOCALE[locale]} />
	{#each LOCALES.filter((l) => l !== locale) as l (l)}
		<meta property="og:locale:alternate" content={OG_LOCALE[l]} />
	{/each}
	<meta property="og:type" content={type} />
	<meta property="og:title" content={fullTitle} />
	{#if desc}<meta property="og:description" content={desc} />{/if}
	<meta property="og:url" content={canonical} />
	<meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
	{#if imageUrl}
		<meta property="og:image" content={imageUrl} />
	{/if}

	{#each ldJson as json, i (i)}
		{@html `<script type="application/ld+json">${json}</script>`}
	{/each}
</svelte:head>
