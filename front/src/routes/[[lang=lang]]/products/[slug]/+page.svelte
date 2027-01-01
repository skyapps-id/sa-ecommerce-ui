<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { enhance } from '$app/forms';
	import { codeMessage } from '@sa-ecommerce/api';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import WeightIcon from '@lucide/svelte/icons/weight';
	import XIcon from '@lucide/svelte/icons/x';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import Countdown from '#lib/components/flash/Countdown.svelte';
	import QuantityStepper from '#lib/components/cart/QuantityStepper.svelte';
	import ProductPromos from '#lib/components/promo/ProductPromos.svelte';
	import BuyingInfo from '#lib/components/product/BuyingInfo.svelte';
	import ProductGallery from '#lib/components/product/ProductGallery.svelte';
	import ShopLinks from '#lib/components/product/ShopLinks.svelte';
	import RelatedProducts from '#lib/components/product/RelatedProducts.svelte';
	import ProductDetails from '#lib/components/product/ProductDetails.svelte';
	import ProductReviews from '#lib/components/review/ProductReviews.svelte';
	import Stars from '#lib/components/review/Stars.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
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
	import { currentLocale, href, store, t } from '#lib/i18n/page.js';
	import { ratingText } from '#lib/review.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t());

	const p = $derived(data.product);
	/** Only shown, not sold here: no cart, and our own stock is not what is for sale. */
	const catalog = $derived(store().catalog_mode || p.shop_only);

	// What the shopper picked, tied to the product it was picked on. Until then
	// (and during SSR, where effects do not run) the initial selection applies.
	let picked = $state<{ productId: string; selection: Record<string, string> } | null>(null);

	const selection = $derived(picked?.productId === p.id ? picked.selection : initialSelection(p));

	function pick(name: string, value: string) {
		picked = { productId: p.id, selection: choose(p, selection, name, value) };
	}

	const variant = $derived(findVariant(p, selection) ?? p.variants[0]);
	const range = $derived(priceRange(p));
	const discount = $derived(
		variant.compare_at_price ? discountPercent(variant.price, variant.compare_at_price) : 0
	);
	const anyInStock = $derived(p.variants.some((v) => v.in_stock));
	const flash = $derived(variant.flash_sale);
	// The buying information stands beside the photo while there is room for it:
	// each group of options and a flash sale make that column longer, small photos
	// make the main one shorter. Otherwise it is a strip below both.
	const crowding = $derived(
		p.option_names.length + (flash ? 1 : 0) + (p.images.length > 1 ? 1 : 0)
	);
	const infoBeside = $derived(
		!p.option_names.length && !flash ? 'lg' : crowding === 1 ? 'xl' : 'never'
	);
	// A flash price is valid until its session ends (schema.org priceValidUntil).
	const flashUntil = $derived(
		range.min === range.max ? p.variants.find((v) => v.flash_sale)?.flash_sale?.ends_at : undefined
	);
	const url = $derived(`${PUBLIC_SITE_URL}${href(`/products/${p.slug}`)}`);

	// Add to cart
	let quantity = $state(1);
	let busy = $state<'add' | 'buy' | null>(null);
	let toastAt = $state(0);
	const failure = $derived(form && 'code' in form && form.variantId === variant.id ? form : null);
	const failureText = $derived.by(() => {
		if (!failure) return '';
		if (failure.code === 'FLASH_SALE_LIMIT_EXCEEDED') {
			return m.flash.addLimit(
				Number(failure.details.max ?? 0),
				Number(failure.details.in_cart ?? 0)
			);
		}
		if (failure.code === 'OUT_OF_STOCK') {
			return m.product.stockLeft(
				Number(failure.details.available ?? 0),
				Number(failure.details.in_cart ?? 0)
			);
		}
		return codeMessage(failure.code, currentLocale());
	});

	// The "added" note shows for a few seconds after each add.
	$effect(() => {
		const at = form && 'added' in form ? (form.added?.at ?? 0) : 0;
		if (!at) return;
		toastAt = at;
		const timer = setTimeout(() => (toastAt = 0), 5000);
		return () => clearTimeout(timer);
	});

	// What another shop has in stock is not known here.
	const availability = $derived(
		p.shop_only
			? {}
			: { availability: `https://schema.org/${anyInStock ? 'InStock' : 'OutOfStock'}` }
	);
	const jsonLd = $derived([
		{
			'@type': 'Product',
			name: p.name,
			inLanguage: currentLocale(),
			description: metaDescription(p.description, p.name),
			image: p.images.map((i) => i.url),
			category: p.category.name,
			...(p.specs.length
				? {
						additionalProperty: p.specs.map((s) => ({
							'@type': 'PropertyValue',
							name: s.name,
							value: s.value
						}))
					}
				: {}),
			...(p.rating?.count
				? {
						aggregateRating: {
							'@type': 'AggregateRating',
							ratingValue: p.rating.average,
							reviewCount: p.rating.count
						}
					}
				: {}),
			...(p.variants.length === 1 ? { sku: p.variants[0].sku } : {}),
			offers:
				range.min === range.max
					? {
							'@type': 'Offer',
							url,
							priceCurrency: 'IDR',
							price: range.min,
							...(flashUntil ? { priceValidUntil: flashUntil.slice(0, 10) } : {}),
							...availability
						}
					: {
							'@type': 'AggregateOffer',
							url,
							priceCurrency: 'IDR',
							lowPrice: range.min,
							highPrice: range.max,
							offerCount: p.variants.length,
							...availability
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
	description={metaDescription(p.description, m.product.metaFallback(p.name, store().name))}
	image={p.images[0]?.url}
	type="product"
	{jsonLd}
/>

<div class="mx-auto max-w-7xl px-4 py-8 max-md:pb-28 sm:px-6">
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

	<div class="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-[5fr_6fr] lg:gap-12">
		<div class="min-w-0">
			{#key p.id}<ProductGallery images={p.images} name={p.name} />{/key}
		</div>

		<div class="flex min-w-0 flex-col">
			<a
				href={href(`/categories/${p.category.slug}`)}
				class="inline-flex h-8 items-center self-start rounded-full bg-secondary px-3 text-sm font-medium text-secondary-foreground hover:underline"
			>
				{p.category.name}
			</a>
			<h1 class="mt-3 text-2xl font-bold text-balance sm:text-3xl">{p.name}</h1>
			{#if p.rating?.count}
				<a
					href="#reviews"
					class="mt-2 inline-flex min-h-8 items-center gap-2 self-start text-sm hover:underline"
				>
					<Stars value={p.rating.average} />
					<span class="font-semibold tabular-nums">
						{ratingText(p.rating.average, currentLocale())}
					</span>
					<span class="text-muted-foreground">{m.reviews.count(p.rating.count)}</span>
				</a>
			{/if}

			{#if flash}
				<div
					class="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-t-xl bg-linear-to-r from-promo to-promo/80 px-4 py-2.5 text-promo-foreground"
				>
					<p class="flex items-center gap-1.5 text-lg font-extrabold tracking-tight italic">
						<ZapIcon class="size-5 fill-current" aria-hidden="true" />{m.flash.title}
					</p>
					<p class="flex items-center gap-2 text-sm">
						<span>{m.flash.endsIn}</span>
						{#key flash.ends_at}
							<Countdown
								target={flash.ends_at}
								label={m.flash.endsInSpoken}
								boxClass="bg-background text-foreground"
								onend={() => location.reload()}
							/>
						{/key}
					</p>
				</div>
			{/if}
			<div
				class={cn(
					'flex flex-wrap items-baseline gap-x-3 gap-y-1',
					flash ? 'rounded-b-xl bg-promo/5 px-4 py-3' : 'mt-4'
				)}
				aria-live="polite"
			>
				<p class={cn('text-3xl font-bold', flash ? 'text-promo' : 'text-primary')}>
					{formatRupiah(variant.price)}
				</p>
				{#if variant.compare_at_price && discount > 0}
					<p class="text-muted-foreground line-through">
						<span class="sr-only">{m.product.beforeDiscount}</span>
						{formatRupiah(variant.compare_at_price)}
					</p>
					<span class="rounded-md bg-promo px-2 py-0.5 text-sm font-semibold text-promo-foreground">
						{m.product.save(discount)}
					</span>
				{/if}
				{#if flash}
					<div class="mt-2 flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-sm">
						<span class="flex min-w-40 flex-1 items-center gap-2">
							<span class="h-2 flex-1 overflow-hidden rounded-full bg-promo/15" aria-hidden="true">
								<span
									class="block h-full rounded-full bg-promo"
									style:width="{Math.max(flash.sold_percent, 4)}%"
								></span>
							</span>
							<span class="font-medium text-promo">{m.flash.soldPercent(flash.sold_percent)}</span>
						</span>
						{#if flash.per_customer_limit}
							<span class="text-muted-foreground">
								{m.flash.limit(flash.per_customer_limit)}{data.customer
									? ''
									: ` · ${m.flash.signInFor}`}
							</span>
						{/if}
					</div>
				{/if}
			</div>

			{#if data.promotions.length}<ProductPromos promotions={data.promotions} />{/if}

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
									: 'hover:border-primary'} {catalog || isChoiceAvailable(p, selection, name, value)
									? ''
									: 'text-muted-foreground line-through'}"
							>
								{value}
								{#if !catalog && !isChoiceAvailable(p, selection, name, value)}<span
										class="sr-only"
									>
										{m.product.unavailable}
									</span>{/if}
							</button>
						{/each}
					</div>
				</fieldset>
			{/each}

			{#if !catalog}
				<form
					method="post"
					action="?/add"
					class="mt-6 rounded-2xl border p-4 shadow-xs sm:p-5"
					{@attach enhance(({ submitter }) => {
						busy = submitter?.getAttribute('name') === 'buy' ? 'buy' : 'add';
						return async ({ update }) => {
							await update({ reset: false });
							busy = null;
						};
					})}
				>
					<input type="hidden" name="variant_id" value={variant.id} />
					<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
						<p
							role="status"
							class={cn(
								'flex items-center gap-1.5 font-semibold',
								!variant.in_stock
									? 'text-destructive'
									: variant.low_stock
										? 'text-promo'
										: 'text-primary'
							)}
						>
							{#if variant.in_stock && !variant.low_stock}
								<CircleCheck class="size-4" aria-hidden="true" />
							{:else}
								<CircleAlert class="size-4" aria-hidden="true" />
							{/if}
							{!variant.in_stock
								? m.product.soldOut
								: variant.low_stock
									? m.product.lowStock
									: m.product.inStock}
						</p>
						<p class="flex items-center gap-1.5 text-muted-foreground">
							<WeightIcon class="size-4" aria-hidden="true" />{m.product.weight(
								variant.weight_gram
							)}
						</p>
					</div>
					{#if variant.places.length}
						<p class="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
							<MapPinIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{m.product.places(variant.places.join(', '))}
						</p>
					{/if}
					<ShopLinks links={p.shop_links} product={p.name} only={catalog} />
					{#if variant.in_stock}
						<div class="mt-4 flex items-center justify-between gap-4 border-t pt-4">
							<label for="product-qty" class="font-semibold">{m.product.quantity}</label>
							<QuantityStepper
								id="product-qty"
								name="quantity"
								bind:value={quantity}
								max={99}
								label={m.product.quantity}
							/>
						</div>
					{/if}
					{#if failureText}
						<p
							role="alert"
							class="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
						>
							{failureText}
						</p>
					{/if}

					<!-- On phones the buttons stay at the bottom of the screen, as in marketplace apps. -->
					<div
						class="mt-5 flex gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:mt-0 max-md:border-t max-md:bg-background/95 max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:backdrop-blur md:max-lg:grid"
					>
						{#if variant.in_stock}
							<Button
								type="submit"
								size="lg"
								variant="outline"
								class="min-w-0 flex-1 basis-0 border-primary text-primary hover:bg-secondary hover:text-primary max-md:px-2 max-sm:basis-auto max-sm:text-sm"
								disabled={!!busy}
							>
								{#if busy === 'add'}
									<LoaderCircle class="animate-spin" aria-hidden="true" />{m.product.adding}
								{:else}
									<ShoppingCartIcon class="max-sm:hidden" aria-hidden="true" />{m.product.addToCart}
								{/if}
							</Button>
							<Button
								type="submit"
								name="buy"
								value="1"
								size="lg"
								class="min-w-0 flex-1 basis-0 max-md:px-2 max-sm:basis-auto max-sm:text-sm"
								disabled={!!busy}
							>
								{#if busy === 'buy'}<LoaderCircle class="animate-spin" aria-hidden="true" />{/if}
								{m.product.buyNow}
							</Button>
						{:else}
							<Button
								size="lg"
								class="min-w-0 flex-1 basis-0 max-md:px-2 max-sm:basis-auto max-sm:text-sm"
								disabled
							>
								{m.product.soldOut}
							</Button>
						{/if}
					</div>
				</form>
			{:else}
				<ShopLinks links={p.shop_links} product={p.name} only={catalog} />
			{/if}

			{#if !catalog}
				<BuyingInfo
					layout={crowding ? 'compact' : 'column'}
					class={cn(
						'mt-4 md:hidden',
						infoBeside === 'lg' && 'lg:grid lg:flex-1',
						infoBeside === 'xl' && 'xl:grid xl:flex-1'
					)}
				/>
			{/if}
		</div>
	</div>
	{#if !catalog}
		<BuyingInfo
			layout="wide"
			class={cn(
				'mt-8 hidden md:grid',
				infoBeside === 'lg' && 'lg:hidden',
				infoBeside === 'xl' && 'xl:hidden'
			)}
		/>
	{/if}
	{#if p.specs.length || p.description}
		{#key p.id}<ProductDetails specs={p.specs} description={p.description} />{/key}
	{/if}
	{#if p.rating}
		{#key p.id}
			<ProductReviews productId={p.id} rating={p.rating} first={data.reviews} />
		{/key}
	{/if}
	{#if data.related.length}
		{#key p.id}<RelatedProducts products={data.related} category={p.category} />{/key}
	{/if}
</div>

{#if toastAt}
	<div
		role="status"
		class="fixed inset-x-4 top-20 z-50 flex animate-in items-center gap-3 rounded-xl border bg-background p-3 shadow-lg fade-in slide-in-from-top-2 md:right-6 md:left-auto md:w-96"
	>
		<span class="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
			<CircleCheck class="size-5" aria-hidden="true" />
		</span>
		<div class="min-w-0 flex-1">
			<p class="text-sm font-semibold">{m.product.added}</p>
			<p class="truncate text-sm text-muted-foreground">{p.name}</p>
		</div>
		<Button href={href('/cart')} size="sm">{m.product.viewCart}</Button>
		<button
			type="button"
			class="-mr-1 grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted"
			aria-label={m.cart.continueShopping}
			onclick={() => (toastAt = 0)}
		>
			<XIcon class="size-4" aria-hidden="true" />
		</button>
	</div>
{/if}
