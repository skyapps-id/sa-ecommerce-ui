<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import Seo from '#lib/components/Seo.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import ListingForm from '#lib/components/product/ListingForm.svelte';
	import { href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());
	const c = $derived(data.category);
</script>

<Seo
	title={m.category.title(c.name, data.page)}
	description={m.category.description(c.name)}
	jsonLd={[
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{
					'@type': 'ListItem',
					position: 1,
					name: m.nav.home,
					item: `${PUBLIC_SITE_URL}${href('/')}`
				},
				{
					'@type': 'ListItem',
					position: 2,
					name: c.name,
					item: `${PUBLIC_SITE_URL}${href(`/categories/${c.slug}`)}`
				}
			]
		}
	]}
/>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<nav aria-label={m.nav.breadcrumb} class="text-sm text-muted-foreground">
		<ol class="flex flex-wrap items-center gap-1.5">
			<li><a href={href('/')} class="hover:text-foreground hover:underline">{m.nav.home}</a></li>
			<li aria-hidden="true">/</li>
			<li aria-current="page" class="text-foreground">{c.name}</li>
		</ol>
	</nav>

	<div class="mt-4 flex flex-wrap items-end justify-between gap-4">
		<h1 class="text-3xl font-bold">{c.name}</h1>
		<ListingForm sort={data.sort} place={data.place} />
	</div>

	{#if data.children.length > 0}
		<ul class="mt-6 flex flex-wrap gap-2" aria-label={m.category.subcategories}>
			{#each data.children as child (child.id)}
				<li>
					<a
						href={href(`/categories/${child.slug}`)}
						class="inline-flex h-11 items-center rounded-full border px-4 font-medium transition-colors duration-200 hover:border-primary hover:bg-secondary"
					>
						{child.name}
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<div class="mt-8">
		<ProductGrid
			products={data.products.list}
			pageNumber={data.page}
			place={data.place}
			hasMore={data.products.pagination.has_more}
			empty={m.category.empty}
		/>
	</div>
</div>
