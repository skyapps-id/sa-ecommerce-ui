<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { SITE } from '#lib/config.js';
	import { discountPercent, formatRupiah } from '#lib/format.js';
	import {
		choose,
		findVariant,
		initialSelection,
		isChoiceAvailable,
		metaDescription,
		optionValues,
		priceRange
	} from '#lib/product.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());

	const p = $derived(data.product);

	// What the shopper picked, tied to the product it was picked on. Until then
	// (and during SSR, where effects do not run) the initial selection applies.
	let picked = $state<{ productId: string; selection: Record<string, string> } | null>(null);
	let pickedImage = $state<{ productId: string; index: number } | null>(null);

	const selection = $derived(picked?.productId === p.id ? picked.selection : initialSelection(p));
	const imageIndex = $derived(pickedImage?.productId === p.id ? pickedImage.index : 0);

	function pick(name: string, value: string) {
		picked = { productId: p.id, selection: choose(p, selection, name, value) };
	}

	const variant = $derived(findVariant(p, selection) ?? p.variants[0]);
	const range = $derived(priceRange(p));
	const discount = $derived(
		variant.compare_at_price ? discountPercent(variant.price, variant.compare_at_price) : 0
	);
	const anyInStock = $derived(p.variants.some((v) => v.in_stock));
	const image = $derived(p.images[imageIndex] ?? p.images[0]);
	const url = $derived(`${PUBLIC_SITE_URL}${href(`/products/${p.slug}`)}`);

	const jsonLd = $derived([
		{
			'@type': 'Product',
			name: p.name,
			inLanguage: currentLocale(),
			description: metaDescription(p.description, p.name),
			image: p.images.map((i) => i.url),
			category: p.category.name,
			...(p.variants.length === 1 ? { sku: p.variants[0].sku } : {}),
			offers:
				range.min === range.max
					? {
							'@type': 'Offer',
							url,
							priceCurrency: 'IDR',
							price: range.min,
							availability: `https://schema.org/${anyInStock ? 'InStock' : 'OutOfStock'}`
						}
					: {
							'@type': 'AggregateOffer',
							url,
							priceCurrency: 'IDR',
							lowPrice: range.min,
							highPrice: range.max,
							offerCount: p.variants.length,
							availability: `https://schema.org/${anyInStock ? 'InStock' : 'OutOfStock'}`
						}
		},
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
					name: p.category.name,
					item: `${PUBLIC_SITE_URL}${href(`/categories/${p.category.slug}`)}`
				},
				{ '@type': 'ListItem', position: 3, name: p.name, item: url }
			]
		}
	]);
</script>

<Seo
	title={p.name}
	description={metaDescription(p.description, m.product.metaFallback(p.name, SITE.name))}
	image={p.images[0]?.url}
	type="product"
	{jsonLd}
/>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<nav aria-label={m.nav.breadcrumb} class="text-sm text-muted-foreground">
		<ol class="flex flex-wrap items-center gap-1.5">
			<li><a href={href('/')} class="hover:text-foreground hover:underline">{m.nav.home}</a></li>
			<li aria-hidden="true">/</li>
			<li>
				<a
					href={href(`/categories/${p.category.slug}`)}
					class="hover:text-foreground hover:underline"
				>
					{p.category.name}
				</a>
			</li>
			<li aria-hidden="true">/</li>
			<li aria-current="page" class="line-clamp-1 text-foreground">{p.name}</li>
		</ol>
	</nav>

	<div class="mt-6 grid gap-8 md:grid-cols-2 lg:gap-12">
		<div class="space-y-3">
			<div class="aspect-square overflow-hidden rounded-2xl bg-muted">
				{#if image}
					<img
						src={image.url}
						alt={image.alt || p.name}
						width="800"
						height="800"
						fetchpriority="high"
						class="size-full object-cover"
					/>
				{:else}
					<div class="flex size-full items-center justify-center" aria-hidden="true">
						<ImageIcon class="size-16 text-muted-foreground/50" />
					</div>
				{/if}
			</div>
			{#if p.images.length > 1}
				<ul class="grid grid-cols-5 gap-2" aria-label={m.product.images}>
					{#each p.images as img, i (img.url)}
						<li>
							<button
								type="button"
								onclick={() => (pickedImage = { productId: p.id, index: i })}
								aria-label={m.product.showImage(i + 1)}
								aria-current={i === imageIndex ? 'true' : undefined}
								class="block aspect-square w-full cursor-pointer overflow-hidden rounded-lg border-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none {i ===
								imageIndex
									? 'border-primary'
									: 'border-transparent'}"
							>
								<img src={img.url} alt="" loading="lazy" class="size-full object-cover" />
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<div>
			<h1 class="text-2xl font-bold sm:text-3xl">{p.name}</h1>

			<div class="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1" aria-live="polite">
				<p class="text-3xl font-bold text-primary">{formatRupiah(variant.price)}</p>
				{#if variant.compare_at_price && discount > 0}
					<p class="text-muted-foreground line-through">
						<span class="sr-only">{m.product.beforeDiscount}</span>
						{formatRupiah(variant.compare_at_price)}
					</p>
					<span class="rounded-md bg-promo px-2 py-0.5 text-sm font-semibold text-promo-foreground">
						{m.product.save(discount)}
					</span>
				{/if}
			</div>

			{#each p.option_names as name (name)}
				<fieldset class="mt-6">
					<legend class="font-semibold">
						{name}: <span class="font-normal text-muted-foreground">{selection[name]}</span>
					</legend>
					<div class="mt-2 flex flex-wrap gap-2">
						{#each optionValues(p, name) as value (value)}
							<button
								type="button"
								role="radio"
								aria-checked={selection[name] === value}
								onclick={() => pick(name, value)}
								class="h-11 min-w-11 cursor-pointer rounded-lg border px-4 font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none {selection[
									name
								] === value
									? 'border-primary bg-secondary text-secondary-foreground'
									: 'hover:border-primary'} {isChoiceAvailable(p, selection, name, value)
									? ''
									: 'text-muted-foreground line-through'}"
							>
								{value}
								{#if !isChoiceAvailable(p, selection, name, value)}<span class="sr-only">
										{m.product.unavailable}
									</span>{/if}
							</button>
						{/each}
					</div>
				</fieldset>
			{/each}

			<p class="mt-6 text-sm" role="status">
				{#if !variant.in_stock}
					<span class="font-semibold text-destructive">{m.product.soldOut}</span>
				{:else if variant.low_stock}
					<span class="font-semibold text-promo">{m.product.lowStock}</span>
				{:else}
					<span class="text-primary">{m.product.inStock}</span>
				{/if}
				<span class="text-muted-foreground">· {m.product.weight(variant.weight_gram)}</span>
			</p>

			<!-- Cart arrives in ROADMAP M3. -->
			<Button size="lg" class="mt-4 w-full sm:w-auto" disabled>
				<ShoppingCartIcon aria-hidden="true" />
				{variant.in_stock ? m.product.cartSoon : m.product.soldOut}
			</Button>

			{#if p.description}
				<section class="mt-10">
					<h2 class="text-lg font-semibold">{m.product.description}</h2>
					<p class="mt-2 whitespace-pre-line text-muted-foreground">{p.description}</p>
				</section>
			{/if}
		</div>
	</div>
</div>
