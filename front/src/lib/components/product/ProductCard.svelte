<script lang="ts">
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import StarIcon from '@lucide/svelte/icons/star';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import type { PublicProductSummary } from '@sa-ecommerce/api';
	import { categoryIcon } from '#lib/category-icon.js';
	import { placesShort } from '#lib/checkout.js';
	import { discountPercent, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, store, t } from '#lib/i18n/page.js';
	import { ratingText } from '#lib/review.js';

	interface Props {
		product: PublicProductSummary;
		/** Above-the-fold cards load eagerly to help LCP. */
		eager?: boolean;
	}

	let { product, eager = false }: Props = $props();

	const m = $derived(t().product);

	// Without a photo the card shows what kind of product it is.
	const PlaceholderIcon = $derived(categoryIcon([product.category.slug]));
	const discount = $derived(
		product.compare_at_price ? discountPercent(product.price_min, product.compare_at_price) : 0
	);
</script>

<article class="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card">
	<div class="relative aspect-square bg-muted">
		{#if product.image_url}
			<img
				src={product.image_url}
				alt=""
				width="400"
				height="400"
				loading={eager ? 'eager' : 'lazy'}
				class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
			/>
		{:else}
			<div
				class="flex size-full items-center justify-center bg-secondary/60 text-primary/40"
				aria-hidden="true"
			>
				<PlaceholderIcon class="size-14 stroke-1" />
			</div>
		{/if}
		{#if discount > 0}
			<span
				class="absolute top-2 left-2 rounded-md bg-promo px-2 py-0.5 text-xs font-semibold text-promo-foreground"
			>
				-{discount}%
			</span>
		{/if}
		{#if product.flash_ends_at}
			<span
				class="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-md bg-foreground px-1.5 py-0.5 text-xs font-bold text-background italic"
			>
				<ZapIcon class="size-3 fill-current" aria-hidden="true" />{t().flash.badge}
			</span>
		{/if}
		<!-- Our own stock says nothing about the other shops it is sold in. -->
		{#if !product.in_stock && !product.shop_only && !store().catalog_mode}
			<span
				class="absolute inset-x-0 bottom-0 bg-foreground/80 py-1 text-center text-xs font-medium text-background"
			>
				{m.soldOut}
			</span>
		{/if}
	</div>
	<div class="flex flex-1 flex-col gap-1 p-3">
		<p class="text-xs text-muted-foreground">{product.category.name}</p>
		<h3 class="line-clamp-2 font-medium">
			<!-- The link covers the card, so the whole card is one target. -->
			<a
				href={href(`/products/${product.slug}`)}
				class="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
			>
				{product.name}
			</a>
		</h3>
		{#if product.rating}
			<p class="flex items-center gap-1 text-xs tabular-nums">
				<StarIcon class="size-3.5 fill-current text-amber-500" aria-hidden="true" />
				<span class="sr-only">{t().reviews.stars(product.rating.average)}</span>
				<span class="font-semibold" aria-hidden="true">
					{ratingText(product.rating.average, currentLocale())}
				</span>
				<span class="text-muted-foreground" aria-hidden="true">({product.rating.count})</span>
				<span class="sr-only">, {t().reviews.count(product.rating.count)}</span>
			</p>
		{/if}
		<p class="mt-auto flex flex-wrap items-baseline gap-x-1.5 pt-1">
			<span class="font-semibold">
				{product.price_min === product.price_max ? '' : `${m.from} `}{formatRupiah(
					product.price_min
				)}
			</span>
			{#if product.compare_at_price && discount > 0}
				<span class="text-xs text-muted-foreground line-through">
					<span class="sr-only">{m.beforeDiscount}</span>
					{formatRupiah(product.compare_at_price)}
				</span>
			{/if}
		</p>
		{#if product.places.length}
			<p class="flex items-center gap-1 text-xs text-muted-foreground">
				<MapPinIcon class="size-3.5 shrink-0" aria-hidden="true" />
				<span class="truncate" aria-hidden="true">{placesShort(product.places)}</span>
				<span class="sr-only">{m.places(product.places.join(', '))}</span>
			</p>
		{/if}
	</div>
</article>
