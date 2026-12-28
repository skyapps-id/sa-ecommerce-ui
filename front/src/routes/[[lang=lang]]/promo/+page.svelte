<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import SortForm from '#lib/components/product/SortForm.svelte';
	import { href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());
	const promo = $derived(m.promo);
</script>

<Seo title={promo.title(data.page)} description={promo.description} />

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<nav aria-label={m.nav.breadcrumb} class="text-sm text-muted-foreground">
		<ol class="flex flex-wrap items-center gap-1.5">
			<li><a href={href('/')} class="hover:text-foreground hover:underline">{m.nav.home}</a></li>
			<li aria-hidden="true">/</li>
			<li aria-current="page" class="text-foreground">{promo.heading}</li>
		</ol>
	</nav>

	<div class="mt-4 flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-3xl font-bold">{promo.heading}</h1>
			<p class="mt-2 max-w-prose text-muted-foreground">{promo.intro}</p>
		</div>
		<SortForm sort={data.sort} />
	</div>

	<div class="mt-6">
		<ProductGrid
			products={data.products.list}
			pageNumber={data.page}
			hasMore={data.products.pagination.has_more}
			empty={promo.empty}
		/>
	</div>
</div>
