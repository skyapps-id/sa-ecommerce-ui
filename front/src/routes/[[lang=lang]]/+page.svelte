<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import LayoutGridIcon from '@lucide/svelte/icons/layout-grid';
	import PercentIcon from '@lucide/svelte/icons/percent';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import Seo from '#lib/components/Seo.svelte';
	import BuyingInfo from '#lib/components/product/BuyingInfo.svelte';
	import CategoryShelf from '#lib/components/home/CategoryShelf.svelte';
	import ProductCard from '#lib/components/product/ProductCard.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import HeroCarousel from '#lib/components/home/HeroCarousel.svelte';
	import FlashSaleSection from '#lib/components/flash/FlashSaleSection.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { organizationLd } from '#lib/store.js';
	import { categoryIcon } from '#lib/category-icon.js';
	import { cn } from '#lib/utils.js';
	import { currentLocale, href, store, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());
	const home = $derived(m.home);
	const s = $derived(store());
	// One row, the last tile leading to all of them: swipeable on phones and
	// tablets, 7 + 1 on desktop.
	const categories = $derived(
		data.categories.map((c) => ({
			...c,
			photo: data.photos[c.id],
			Icon: categoryIcon([c.slugs?.id, c.slug])
		}))
	);
	const tile =
		'group flex h-full flex-col gap-2 rounded-2xl text-center text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none';
	const tileArt =
		'grid aspect-square w-full place-items-center overflow-hidden rounded-2xl bg-secondary text-primary';
</script>

<Seo
	jsonLd={[
		{
			'@type': 'WebSite',
			name: s.name,
			url: `${PUBLIC_SITE_URL}${href('/')}`,
			inLanguage: currentLocale(),
			potentialAction: {
				'@type': 'SearchAction',
				target: `${PUBLIC_SITE_URL}${href('/search')}?q={search_term_string}`,
				'query-input': 'required name=search_term_string'
			}
		},
		organizationLd(s, PUBLIC_SITE_URL)
	]}
/>

{#if data.banners.length > 0}
	<h1 class="sr-only">{s.tagline ? `${s.name}: ${s.tagline}` : s.name}</h1>
	<div class="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
		<HeroCarousel banners={data.banners} />
	</div>
{:else}
	<!-- No live banners: a plain welcome. -->
	<section class="bg-secondary">
		<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-20">
			<p class="text-sm font-semibold text-promo">{home.promo}</p>
			<h1 class="mt-2 max-w-3xl text-4xl font-bold text-secondary-foreground sm:text-5xl">
				{s.tagline || s.name}
			</h1>
			{#if s.description}
				<p class="mt-4 max-w-prose text-lg text-muted-foreground">{s.description}</p>
			{/if}
			<div class="mt-8 flex flex-wrap gap-3">
				<Button href="#categories" size="lg">{home.shopNow}</Button>
				<Button href={href('/promo')} size="lg" variant="outline">{home.seePromo}</Button>
			</div>
		</div>
	</section>
{/if}

{#if !s.catalog_mode}
	<div class="mx-auto max-w-7xl px-4 pt-4 sm:px-6 md:pt-6">
		<BuyingInfo layout="wide" />
	</div>
{/if}

<section id="categories" class="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6">
	<h2 class="text-2xl font-bold">{home.byCategory}</h2>

	{#if data.apiDown}
		<p class="mt-4 rounded-lg border border-dashed p-6 text-muted-foreground" role="status">
			{home.categoriesDown}
		</p>
	{:else if data.categories.length === 0}
		<p class="mt-4 rounded-lg border border-dashed p-6 text-muted-foreground">
			{home.noCategories}
		</p>
	{:else}
		<ul
			class="-mx-4 mt-5 flex snap-x scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0"
		>
			{#each categories as c, i (c.id)}
				<li class={cn('w-22 shrink-0 snap-start sm:w-28 lg:w-auto', i >= 7 && 'lg:hidden')}>
					<a href={href(`/categories/${c.slug}`)} class={tile}>
						<span class={tileArt}>
							{#if c.photo}
								<img
									src={c.photo}
									alt=""
									width="200"
									height="200"
									class="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
								/>
							{:else}
								<c.Icon class="size-8" aria-hidden="true" />
							{/if}
						</span>
						<span class="line-clamp-2 leading-snug group-hover:text-primary">{c.name}</span>
					</a>
				</li>
			{/each}
			<li class="w-22 shrink-0 snap-start sm:w-28 lg:w-auto">
				<a href={href('/categories')} class={tile}>
					<span
						class={cn(
							tileArt,
							'transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground'
						)}
					>
						<LayoutGridIcon class="size-8" aria-hidden="true" />
					</span>
					<span class="line-clamp-2 leading-snug group-hover:text-primary">
						{home.moreCategories}
					</span>
				</a>
			</li>
		</ul>
	{/if}
</section>

{#if data.flashSale && !s.catalog_mode}
	<FlashSaleSection sale={data.flashSale} />
{/if}

{#if data.onSale.length > 0}
	<!-- Swipeable row on phones and tablets; five cards in a row on desktop. -->
	<section aria-labelledby="on-sale-heading" class="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
		<div class="rounded-2xl border border-promo/15 bg-promo/5 py-5 sm:py-6">
			<div class="flex items-center justify-between gap-3 px-4 sm:px-6">
				<div class="flex items-center gap-3">
					<span
						class="grid size-10 shrink-0 place-items-center rounded-xl bg-promo text-promo-foreground"
						aria-hidden="true"
					>
						<PercentIcon class="size-5" />
					</span>
					<div>
						<h2 id="on-sale-heading" class="text-xl font-bold sm:text-2xl">{home.onSale}</h2>
						<p class="text-sm text-muted-foreground">{home.onSaleText}</p>
					</div>
				</div>
				<a
					href={href('/promo')}
					class="inline-flex h-11 shrink-0 items-center gap-0.5 text-sm font-semibold text-promo hover:underline"
				>
					{home.seeAll}
					<ChevronRightIcon class="size-4" aria-hidden="true" />
				</a>
			</div>
			<ul
				class="mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:grid lg:grid-cols-5 lg:overflow-visible"
			>
				{#each data.onSale as p, i (p.id)}
					<li
						class={cn(
							'w-[42%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-auto',
							i >= 5 && 'lg:hidden'
						)}
					>
						<ProductCard product={p} />
					</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

{#each data.shelves as shelf, i (shelf.category.id)}
	<CategoryShelf {shelf} light={i % 2 === 1} />
{/each}

{#if !data.apiDown}
	<section class="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
		<div class="flex items-center justify-between gap-3">
			<h2 class="text-2xl font-bold">{home.newest}</h2>
			<a
				href={href('/search')}
				class="inline-flex h-11 shrink-0 items-center gap-0.5 text-sm font-semibold text-primary hover:underline"
			>
				{home.seeAll}
				<ChevronRightIcon class="size-4" aria-hidden="true" />
			</a>
		</div>
		<div class="mt-3">
			<ProductGrid products={data.products} dense />
		</div>
	</section>
{/if}
