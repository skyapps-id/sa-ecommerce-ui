<script lang="ts">
	import { page } from '$app/state';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PublicProductSummary } from '@sa-ecommerce/api';
	import { Button } from '#lib/components/ui/button/index.js';
	import { pageHref, paramHref } from '#lib/listing.js';
	import { cn } from '#lib/utils.js';
	import { t } from '#lib/i18n/page.js';
	import ProductCard from './ProductCard.svelte';

	interface Props {
		products: PublicProductSummary[];
		/** Current page and whether a next page exists; omit to hide paging. */
		pageNumber?: number;
		hasMore?: boolean;
		empty?: string;
		/** The city the products were filtered by, to say so when there are none. */
		place?: string;
		/** Smaller cards, five in a row on desktop; meant for ten products. */
		dense?: boolean;
	}

	let { products, pageNumber, hasMore = false, empty, place, dense = false }: Props = $props();

	const m = $derived(t().listing);
</script>

{#if products.length === 0 && place}
	<div class="rounded-lg border border-dashed p-6 text-muted-foreground">
		<p>{m.emptyIn(place)}</p>
		<Button href={paramHref(page.url, 'place', '')} variant="outline" class="mt-3">
			{m.clearPlace}
		</Button>
	</div>
{:else if products.length === 0}
	<p class="rounded-lg border border-dashed p-6 text-muted-foreground">{empty ?? m.empty}</p>
{:else}
	<ul
		class={cn(
			'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4',
			dense ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
		)}
	>
		{#each products as p, i (p.id)}
			<!-- Three in a row leaves the tenth alone. -->
			<li class={dense && i === 9 ? 'sm:max-lg:hidden' : undefined}>
				<ProductCard product={p} eager={!dense && i < 4} />
			</li>
		{/each}
	</ul>
{/if}

{#if pageNumber && (pageNumber > 1 || hasMore)}
	<nav aria-label={m.pagesLabel} class="mt-8 flex items-center justify-center gap-3">
		{#if pageNumber > 1}
			<Button href={pageHref(page.url, pageNumber - 1)} variant="outline" rel="prev">
				<ChevronLeftIcon aria-hidden="true" />
				{m.previous}
			</Button>
		{/if}
		<span class="text-sm text-muted-foreground">{m.page(pageNumber)}</span>
		{#if hasMore}
			<Button href={pageHref(page.url, pageNumber + 1)} variant="outline" rel="next">
				{m.next}
				<ChevronRightIcon aria-hidden="true" />
			</Button>
		{/if}
	</nav>
{/if}
