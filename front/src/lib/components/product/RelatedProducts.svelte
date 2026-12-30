<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PublicProduct, PublicProductSummary } from '@sa-ecommerce/api';
	import ProductCard from './ProductCard.svelte';
	import { href, t } from '#lib/i18n/page.js';

	interface Props {
		products: PublicProductSummary[];
		/** Of the opened product; the link leads to the rest of it. */
		category: PublicProduct['category'];
	}

	let { products, category }: Props = $props();

	const m = $derived(t());
	// Alone in its category there is nothing more to see there.
	const hasMore = $derived(products.some((p) => p.category.id === category.id));
</script>

<!-- A swipeable row on phones and tablets, five in a row on desktop. -->
<section class="mt-12" aria-labelledby="related-title">
	<div class="flex items-center justify-between gap-3">
		<h2 id="related-title" class="text-xl font-bold sm:text-2xl">{m.product.related}</h2>
		{#if hasMore}
			<a
				href={href(`/categories/${category.slug}`)}
				class="inline-flex h-11 shrink-0 items-center gap-0.5 text-sm font-semibold text-primary hover:underline"
			>
				{m.home.seeAll}
				<span class="sr-only">: {category.name}</span>
				<ChevronRightIcon class="size-4" aria-hidden="true" />
			</a>
		{/if}
	</div>
	<ul
		class="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0"
	>
		{#each products as p (p.id)}
			<li class="w-[42%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-auto">
				<ProductCard product={p} />
			</li>
		{/each}
	</ul>
</section>
