<script lang="ts">
	import DiscountLabel from '#lib/components/promo/DiscountLabel.svelte';
	import { enhance } from '$app/forms';
	import { codeMessage, isPositiveMoney, promotionLine, type CartItem } from '@sa-ecommerce/api';
	import PackageIcon from '@lucide/svelte/icons/package';
	import ImageIcon from '@lucide/svelte/icons/image';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
	import ShoppingCart from '@lucide/svelte/icons/shopping-cart';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import { formatHourMinute } from '#lib/countdown.js';
	import Seo from '#lib/components/Seo.svelte';
	import CartPromos from '#lib/components/promo/CartPromos.svelte';
	import QuantityStepper from '#lib/components/cart/QuantityStepper.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { branchLabel } from '#lib/checkout.js';
	import { formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().cart);
	const cart = $derived(data.cart);
	const items = $derived(cart?.items ?? []);
	// Pieces that count towards the total: lines without a problem.
	const readyCount = $derived(
		items.filter((i) => i.problem === '').reduce((n, i) => n + i.quantity, 0)
	);

	/** The parcels it becomes, each with its own heading; what cannot be bought comes first. */
	const parcels = $derived.by(() => {
		const groups = cart?.groups ?? [];
		if (!groups.length) return [{ id: 'all', from: '', items }];
		const grouped = new Set(groups.flatMap((g) => g.variant_ids));
		const branches = groups.map((g) => g.branch);
		return [
			{ id: 'none', from: '', items: items.filter((i) => !grouped.has(i.variant_id)) },
			...groups.map((g) => ({
				id: g.branch.id,
				from: t().checkout.shipsFrom(branchLabel(g.branch, branches)),
				items: items.filter((i) => g.variant_ids.includes(i.variant_id))
			}))
		].filter((p) => p.items.length > 0);
	});

	const promos = $derived(cart?.promotions ?? null);
	const promoNote = $derived(promos?.free_shipping || promos?.hint ? promos : null);
	const total = $derived(promos?.total ?? cart?.subtotal ?? '0');

	/** The line a change is being saved for; its controls wait. */
	let pending = $state<string | null>(null);

	const failureFor = (id: string) =>
		form && 'code' in form && form.variantId === id ? form : null;

	function failureText(item: CartItem): string {
		const f = failureFor(item.variant_id);
		if (!f) return '';
		if (f.code === 'OUT_OF_STOCK') {
			return t().product.stockLeft(Number(f.details.available ?? 0), 0);
		}
		if (f.code === 'FLASH_SALE_LIMIT_EXCEEDED') {
			return t().flash.addLimit(Number(f.details.max ?? 0), 0);
		}
		return codeMessage(f.code, currentLocale());
	}

	function problemText(item: CartItem): string {
		if (item.problem === 'unavailable') return m.unavailable;
		if (item.problem === 'out_of_stock') return m.outOfStock;
		if (item.problem === 'insufficient_stock') return m.onlyLeft(item.max_quantity);
		if (item.problem === 'flash_limit') return t().flash.cartLimit(item.max_quantity);
		return '';
	}

	// Each change submits its own small form; the page reloads the cart after.
	const saving = (id: string) =>
		enhance(() => {
			pending = id;
			return async ({ update }) => {
				await update({ reset: false });
				pending = null;
			};
		});
</script>

<Seo title={m.title} noindex />

<div class="mx-auto max-w-7xl px-4 py-6 max-lg:pb-36 sm:px-6 sm:py-8">
	<h1 class="text-2xl font-bold">
		{m.title}
		{#if items.length > 0}
			<span class="text-base font-normal text-muted-foreground">
				· {m.items(cart?.item_count ?? 0)}
			</span>
		{/if}
	</h1>

	{#if form && 'removed' in form}
		<p role="status" class="sr-only">{m.removed}</p>
	{/if}

	{#if items.length === 0}
		<div
			class="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-muted/40 px-6 py-16 text-center"
		>
			<span class="grid size-16 place-items-center rounded-full bg-secondary text-primary">
				<ShoppingCart class="size-8" aria-hidden="true" />
			</span>
			<p class="mt-1 font-heading text-lg font-medium">{m.empty}</p>
			<p class="max-w-sm text-sm text-muted-foreground">{m.emptyHelp}</p>
			<Button href={href('/search')} class="mt-2">
				<ShoppingBag aria-hidden="true" />{m.startShopping}
			</Button>
		</div>
	{:else}
		<div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
			<section aria-label={m.title} class="min-w-0 space-y-4">
				{#if cart?.has_problems}
					<p
						class="flex items-start gap-2 rounded-lg bg-promo/10 px-4 py-3 text-sm text-promo"
						role="note"
					>
						<TriangleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.problems}
					</p>
				{/if}

				{#each parcels as p (p.id)}
					<div class="rounded-xl border bg-card">
						{#if p.from}
							<h2
								class="flex items-center gap-2 border-b px-4 py-3 font-sans text-sm font-semibold tracking-normal"
							>
								<PackageIcon class="size-4 shrink-0 text-primary" aria-hidden="true" />{p.from}
							</h2>
						{/if}
						<ul class="divide-y">
							{#each p.items as item (item.variant_id)}
								{@render line(item)}
							{/each}
						</ul>
					</div>
				{/each}

				{#if promoNote}
					<div class="lg:hidden"><CartPromos promotions={promoNote} /></div>
				{/if}

				<Button href={href('/search')} variant="ghost" class="-ml-2">
					<ArrowLeft aria-hidden="true" />{m.continueShopping}
				</Button>
			</section>

			<aside class="rounded-xl border bg-card p-5 max-lg:hidden lg:sticky lg:top-24">
				<h2 class="text-lg font-semibold">{m.summary}</h2>
				{@render summary()}
			</aside>
		</div>

		<!-- Phones: the total and checkout stay at the bottom of the screen. -->
		<div
			class="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
		>
			<div class="mx-auto flex max-w-7xl items-center gap-4">
				<div class="min-w-0 flex-1">
					<p class="text-xs text-muted-foreground">
						{#if promos && isPositiveMoney(promos.discount)}
							<span class="font-medium text-primary">
								{t().vouchers.saves(formatRupiah(promos.discount))}
							</span>
						{:else}{m.subtotal(readyCount)}{/if}
					</p>
					<p class="text-lg font-bold text-primary tabular-nums">{formatRupiah(total)}</p>
				</div>
				{@render checkoutButton('')}
			</div>
		</div>
	{/if}
</div>

{#snippet line(item: CartItem)}
	<li class="flex gap-3 p-4 sm:gap-4">
		<a
			href={href(`/products/${item.product_slug}`)}
			class={cn(
				'block size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24',
				item.problem && 'opacity-60 grayscale'
			)}
			tabindex="-1"
			aria-hidden="true"
		>
			{#if item.image_url}
				<img src={item.image_url} alt="" loading="lazy" class="size-full object-cover" />
			{:else}
				<span class="grid size-full place-items-center">
					<ImageIcon class="size-8 text-muted-foreground/50" />
				</span>
			{/if}
		</a>

		<div class="min-w-0 flex-1">
			<div class="flex items-start justify-between gap-2">
				<div class="min-w-0">
					<a
						href={href(`/products/${item.product_slug}`)}
						class="line-clamp-2 font-medium hover:underline"
					>
						{item.product_name}
					</a>
					{#if item.variant_label}
						<p class="mt-0.5 text-sm text-muted-foreground">{item.variant_label}</p>
					{/if}
					{#if item.flash_sale}
						<p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
							<span
								class="inline-flex items-center gap-0.5 rounded bg-promo px-1.5 py-0.5 font-bold text-promo-foreground italic"
							>
								<ZapIcon class="size-3 fill-current" aria-hidden="true" />{t().flash.badge}
							</span>
							<span class="text-promo">
								{t().flash.cartEndsAt(formatHourMinute(item.flash_sale.ends_at, currentLocale()))}
							</span>
						</p>
						{#if item.flash_sale.per_customer_limit && !data.customer}
							<p class="mt-1 text-xs text-muted-foreground">
								<a
									href={href(`/login?redirect=${encodeURIComponent(href('/cart'))}`)}
									class="font-medium text-primary hover:underline"
								>
									{t().flash.cartSignIn}
								</a>
							</p>
						{/if}
					{/if}
				</div>
				<form method="post" action="?/remove" {@attach saving(item.variant_id)}>
					<input type="hidden" name="variant_id" value={item.variant_id} />
					<Button
						type="submit"
						variant="ghost"
						size="icon"
						class="-mt-2 -mr-2 text-muted-foreground hover:text-destructive"
						aria-label={m.removeItem(item.product_name)}
						disabled={pending === item.variant_id}
					>
						<Trash2 aria-hidden="true" />
					</Button>
				</form>
			</div>

			{#if item.problem}
				<p
					class={cn(
						'mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm font-medium',
						item.problem === 'insufficient_stock' || item.problem === 'flash_limit'
							? 'bg-promo/10 text-promo'
							: 'bg-destructive/10 text-destructive'
					)}
				>
					<TriangleAlert class="size-3.5" aria-hidden="true" />{problemText(item)}
				</p>
			{/if}

			<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
				<div class="tabular-nums">
					<p class={cn('font-bold', item.problem ? 'text-muted-foreground' : 'text-foreground')}>
						{formatRupiah(item.price)}
					</p>
					{#if item.compare_at_price}
						<p class="text-sm text-muted-foreground line-through">
							<span class="sr-only">{t().product.beforeDiscount}</span>
							{formatRupiah(item.compare_at_price)}
						</p>
					{/if}
				</div>

				{#if item.max_quantity > 0}
					<form
						id="qty-{item.variant_id}"
						method="post"
						action="?/quantity"
						class="flex items-center gap-2"
						{@attach saving(item.variant_id)}
					>
						<input type="hidden" name="variant_id" value={item.variant_id} />
						{#if pending === item.variant_id}
							<LoaderCircle class="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
						{/if}
						<QuantityStepper
							id="qty-input-{item.variant_id}"
							name="quantity"
							value={item.quantity}
							max={Math.max(item.max_quantity, item.quantity)}
							size="sm"
							label={m.quantityOf(item.product_name)}
							disabled={pending === item.variant_id}
							onchange={() =>
								(
									document.getElementById(`qty-${item.variant_id}`) as HTMLFormElement
								)?.requestSubmit()}
						/>
						<noscript><Button type="submit" size="sm" variant="outline">OK</Button></noscript>
					</form>
				{/if}
			</div>

			{#if !item.problem && item.quantity >= item.max_quantity}
				<p class="mt-2 text-right text-xs text-muted-foreground">
					{item.flash_sale ? t().flash.cartLimit(item.max_quantity) : m.onlyLeft(item.max_quantity)}
				</p>
			{/if}

			{#if (item.problem === 'insufficient_stock' || item.problem === 'flash_limit') && item.max_quantity > 0}
				<form method="post" action="?/quantity" class="mt-2" {@attach saving(item.variant_id)}>
					<input type="hidden" name="variant_id" value={item.variant_id} />
					<input type="hidden" name="quantity" value={item.max_quantity} />
					<Button
						type="submit"
						variant="link"
						class="h-auto p-0"
						disabled={pending === item.variant_id}
					>
						{m.fixTo(item.max_quantity)}
					</Button>
				</form>
			{/if}

			{#if failureText(item)}
				<p role="alert" class="mt-2 text-sm text-destructive">{failureText(item)}</p>
			{/if}
		</div>
	</li>
{/snippet}

{#snippet summary()}
	<dl class="mt-4 space-y-2 text-sm">
		<div class="flex justify-between gap-4">
			<dt class="text-muted-foreground">{m.subtotal(readyCount)}</dt>
			<dd class="tabular-nums">{formatRupiah(cart?.subtotal ?? '0')}</dd>
		</div>
		{#each promos?.applied ?? [] as p (p.promotion_id)}
			<div class="flex justify-between gap-4 text-primary">
				<dt class="min-w-0"><DiscountLabel {...promotionLine(p, currentLocale())} /></dt>
				<dd class="whitespace-nowrap tabular-nums">-{formatRupiah(p.discount)}</dd>
			</div>
		{/each}
		<div class="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
			<dt>{m.total}</dt>
			<dd class="text-primary tabular-nums">{formatRupiah(total)}</dd>
		</div>
	</dl>
	<p class="mt-1 text-xs text-muted-foreground">{m.shippingNote}</p>
	{#if promoNote}<div class="mt-4"><CartPromos promotions={promoNote} /></div>{/if}
	{@render checkoutButton('mt-5 w-full')}
{/snippet}

<!-- Lines with a problem must be fixed first; the checkout page would send the shopper back. -->
{#snippet checkoutButton(cls: string)}
	{#if cart?.has_problems || readyCount === 0}
		<Button size="lg" class={cls} disabled>{m.checkout}</Button>
	{:else}
		<Button size="lg" class={cls} href={href('/checkout')}>{m.checkout}</Button>
	{/if}
{/snippet}
