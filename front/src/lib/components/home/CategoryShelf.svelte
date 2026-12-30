<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ProductCard from '#lib/components/product/ProductCard.svelte';
	import type { Shelf } from '#lib/showcase.js';
	import { cn } from '#lib/utils.js';
	import { href, t } from '#lib/i18n/page.js';

	interface Props {
		shelf: Shelf;
		/** Light card instead of the dark one, so shelves in a row differ. */
		light?: boolean;
	}

	let { shelf, light = false }: Props = $props();

	const m = $derived(t().home);
	const headingId = $derived(`shelf-${shelf.category.id}`);
</script>

<!-- The category's card stands left of its products on desktop and above them on
     smaller screens, where the products are a swipeable row. -->
<section
	aria-labelledby={headingId}
	class="mx-auto grid max-w-7xl gap-3 px-4 pb-12 sm:gap-4 sm:px-6 lg:grid-cols-5"
>
	<a
		href={href(`/categories/${shelf.category.slug}`)}
		class={cn(
			'group flex items-center justify-between gap-4 overflow-hidden rounded-2xl p-4 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:p-5 lg:flex-col lg:items-stretch',
			light
				? 'bg-secondary text-secondary-foreground'
				: 'bg-linear-to-br from-secondary-foreground to-primary text-primary-foreground'
		)}
	>
		<div class="min-w-0">
			<h2 id={headingId} class="text-xl font-bold text-balance sm:text-2xl">
				{shelf.category.name}
			</h2>
			<span
				class="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold group-hover:underline"
			>
				{m.seeAll}
				<ArrowRightIcon
					class="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</span>
		</div>
		<img
			src={shelf.cover}
			alt=""
			width="400"
			height="400"
			loading="lazy"
			class="size-24 shrink-0 rounded-xl bg-background object-cover sm:size-28 lg:aspect-square lg:size-auto lg:w-full"
		/>
	</a>
	<ul
		class="-mx-4 flex snap-x snap-mandatory scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:col-span-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0"
	>
		{#each shelf.products as p (p.id)}
			<li class="w-[42%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-auto">
				<ProductCard product={p} />
			</li>
		{/each}
	</ul>
</section>
