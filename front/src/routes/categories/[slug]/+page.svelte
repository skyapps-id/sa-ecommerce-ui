<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import Seo from '#lib/components/Seo.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import SortForm from '#lib/components/product/SortForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const c = $derived(data.category);
	const title = $derived(data.page > 1 ? `${c.name} - Halaman ${data.page}` : c.name);
</script>

<Seo
	{title}
	description="Belanja {c.name} online dengan harga terbaik dan pengiriman ke seluruh Indonesia."
	jsonLd={[
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Beranda', item: `${PUBLIC_SITE_URL}/` },
				{
					'@type': 'ListItem',
					position: 2,
					name: c.name,
					item: `${PUBLIC_SITE_URL}/categories/${c.slug}`
				}
			]
		}
	]}
/>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<nav aria-label="Breadcrumb" class="text-sm text-muted-foreground">
		<ol class="flex flex-wrap items-center gap-1.5">
			<li><a href="/" class="hover:text-foreground hover:underline">Beranda</a></li>
			<li aria-hidden="true">/</li>
			<li aria-current="page" class="text-foreground">{c.name}</li>
		</ol>
	</nav>

	<div class="mt-4 flex flex-wrap items-end justify-between gap-4">
		<h1 class="text-3xl font-bold">{c.name}</h1>
		<SortForm sort={data.sort} />
	</div>

	{#if data.children.length > 0}
		<ul class="mt-6 flex flex-wrap gap-2" aria-label="Sub-kategori">
			{#each data.children as child (child.id)}
				<li>
					<a
						href="/categories/{child.slug}"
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
			hasMore={data.products.pagination.has_more}
			empty="Belum ada produk di kategori ini."
		/>
	</div>
</div>
