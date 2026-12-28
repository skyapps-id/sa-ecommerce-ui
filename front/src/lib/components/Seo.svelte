<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { DEFAULT_LOCALE, LOCALES } from '@sa-ecommerce/api';
	import { SITE } from '#lib/config.js';
	import { OG_LOCALE } from '#lib/i18n/index.js';
	import { currentAlternates, currentLocale, t } from '#lib/i18n/page.js';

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
	const m = $derived(t().site);
	const fullTitle = $derived(title ? `${title} | ${SITE.name}` : `${SITE.name} — ${m.tagline}`);
	const desc = $derived(description ?? m.description);
	// Every language version links to all of them (hreflang); x-default is Indonesian.
	const alternates = $derived(currentAlternates());
	const canonical = $derived(`${PUBLIC_SITE_URL}${alternates[locale]}`);
	const imageUrl = $derived(
		image && !image.startsWith('http') ? `${PUBLIC_SITE_URL}${image}` : image
	);
	// "<" is escaped so a product name can never close the script tag.
	const ldJson = $derived(
		jsonLd.map((d) =>
			JSON.stringify({ '@context': 'https://schema.org', ...d }).replace(/</g, '\\u003c')
		)
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={canonical} />
	{#if noindex}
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

	<meta property="og:site_name" content={SITE.name} />
	<meta property="og:locale" content={OG_LOCALE[locale]} />
	{#each LOCALES.filter((l) => l !== locale) as l (l)}
		<meta property="og:locale:alternate" content={OG_LOCALE[l]} />
	{/each}
	<meta property="og:type" content={type} />
	<meta property="og:title" content={fullTitle} />
	<meta property="og:description" content={desc} />
	<meta property="og:url" content={canonical} />
	<meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
	{#if imageUrl}
		<meta property="og:image" content={imageUrl} />
	{/if}

	{#each ldJson as json, i (i)}
		{@html `<script type="application/ld+json">${json}</script>`}
	{/each}
</svelte:head>
