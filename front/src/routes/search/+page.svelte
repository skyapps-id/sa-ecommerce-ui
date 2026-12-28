<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import Seo from '#lib/components/Seo.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import SortForm from '#lib/components/product/SortForm.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- Search results are endless URL variations: keep them out of the index. -->
<Seo title={data.q ? `Hasil pencarian "${data.q}"` : 'Semua produk'} noindex />

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<form method="get" role="search" class="flex max-w-xl gap-2">
		<label for="search-q" class="sr-only">Cari produk</label>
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
				placeholder="Cari produk"
				class="h-11 pl-10"
			/>
		</div>
		<Button type="submit">Cari</Button>
	</form>

	<div class="mt-6 flex flex-wrap items-end justify-between gap-4">
		<h1 class="text-2xl font-bold">
			{data.q ? `Hasil untuk "${data.q}"` : 'Semua produk'}
		</h1>
		<SortForm sort={data.sort} />
	</div>

	<div class="mt-6">
		<ProductGrid
			products={data.products.list}
			pageNumber={data.page}
			hasMore={data.products.pagination.has_more}
			empty={data.q
				? `Tidak ada produk untuk "${data.q}". Coba kata kunci lain.`
				: 'Belum ada produk.'}
		/>
	</div>
</div>
