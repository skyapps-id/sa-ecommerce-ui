<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import Seo from '#lib/components/Seo.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import ListingForm from '#lib/components/product/ListingForm.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t().search);
</script>

<!-- Search results are endless URL variations: keep them out of the index. -->
<Seo title={data.q ? m.titleFor(data.q) : m.all} noindex />

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<!-- From md up the header has the search box. -->
	<form method="get" role="search" class="mb-3 flex gap-2 md:hidden">
		<label for="search-q" class="sr-only">{m.label}</label>
		<div class="relative flex-1">
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				id="search-q"
				name="q"
				type="search"
				value={data.q}
				placeholder={m.placeholder}
				class="h-11 pl-10 md:h-10"
			/>
		</div>
		{#if data.place}<input type="hidden" name="place" value={data.place} />{/if}
		<input type="hidden" name="sort" value={data.sort} />
		<Button type="submit">{m.submit}</Button>
	</form>

	<!-- On a phone the filters stay with the search box above them. -->
	<div class="flex flex-col-reverse gap-6 md:flex-row md:items-center md:justify-between">
		<h1 class="text-2xl font-bold">
			{data.q ? m.headingFor(data.q) : m.all}
		</h1>
		<ListingForm sort={data.sort} place={data.place} />
	</div>

	<div class="mt-4">
		<ProductGrid
			products={data.products.list}
			pageNumber={data.page}
			place={data.place}
			hasMore={data.products.pagination.has_more}
			empty={data.q ? m.emptyFor(data.q) : undefined}
		/>
	</div>
</div>
