<script lang="ts">
	import { page } from '$app/state';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { SITE } from '#lib/config.js';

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
		description = SITE.description,
		image,
		type = 'website',
		noindex = false,
		jsonLd = []
	}: Props = $props();

	const fullTitle = $derived(title ? `${title} | ${SITE.name}` : `${SITE.name} — ${SITE.tagline}`);
	const canonical = $derived(`${PUBLIC_SITE_URL}${page.url.pathname}`);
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
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	{#if noindex}
		<meta name="robots" content="noindex, nofollow" />
	{/if}

	<meta property="og:site_name" content={SITE.name} />
	<meta property="og:locale" content={SITE.locale} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={fullTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
	{#if imageUrl}
		<meta property="og:image" content={imageUrl} />
	{/if}

	{#each ldJson as json, i (i)}
		{@html `<script type="application/ld+json">${json}</script>`}
	{/each}
</svelte:head>
