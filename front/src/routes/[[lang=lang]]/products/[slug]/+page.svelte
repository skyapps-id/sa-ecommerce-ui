<script lang="ts">
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { enhance } from '$app/forms';
	import { codeMessage } from '@sa-ecommerce/api';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import ImageIcon from '@lucide/svelte/icons/image';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import XIcon from '@lucide/svelte/icons/x';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import Countdown from '#lib/components/flash/Countdown.svelte';
	import QuantityStepper from '#lib/components/cart/QuantityStepper.svelte';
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
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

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
	const flash = $derived(variant.flash_sale);
	// A flash price is valid until its session ends (schema.org priceValidUntil).
	const flashUntil = $derived(
		range.min === range.max ? p.variants.find((v) => v.flash_sale)?.flash_sale?.ends_at : undefined
	);
	const image = $derived(p.images[imageIndex] ?? p.images[0]);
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
							...(flashUntil ? { priceValidUntil: flashUntil.slice(0, 10) } : {}),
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

			{#if flash}
				<div
					class="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-t-xl bg-gradient-to-r from-promo to-promo/80 px-4 py-2.5 text-promo-foreground"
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

			<form
				method="post"
				action="?/add"
				class="mt-6"
				{@attach enhance(({ submitter }) => {
					busy = submitter?.getAttribute('name') === 'buy' ? 'buy' : 'add';
					return async ({ update }) => {
						await update({ reset: false });
						busy = null;
					};
				})}
			>
				<input type="hidden" name="variant_id" value={variant.id} />
				{#if variant.in_stock}
					<div class="flex items-center gap-4">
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
					class="mt-5 flex gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:mt-0 max-md:border-t max-md:bg-background/95 max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:backdrop-blur"
				>
					{#if variant.in_stock}
						<Button
							type="submit"
							size="lg"
							variant="outline"
							class="min-w-0 flex-1 basis-0 border-primary text-primary hover:bg-secondary hover:text-primary max-md:px-3 md:flex-none md:basis-auto"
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
							class="min-w-0 flex-1 basis-0 max-md:px-3 md:flex-none md:basis-auto"
							disabled={!!busy}
						>
							{#if busy === 'buy'}<LoaderCircle class="animate-spin" aria-hidden="true" />{/if}
							{m.product.buyNow}
						</Button>
					{:else}
						<Button
							size="lg"
							class="min-w-0 flex-1 basis-0 max-md:px-3 md:flex-none md:basis-auto"
							disabled
						>
							{m.product.soldOut}
						</Button>
					{/if}
				</div>
			</form>

			{#if p.description}
				<section class="mt-10">
					<h2 class="text-lg font-semibold">{m.product.description}</h2>
					<p class="mt-2 whitespace-pre-line text-muted-foreground">{p.description}</p>
				</section>
			{/if}
		</div>
	</div>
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
