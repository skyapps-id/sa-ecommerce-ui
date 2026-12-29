<script lang="ts">
	import type { Order, OrderStatus, OrderTab } from '@sa-ecommerce/api';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import OrderSteps from '#lib/components/order/OrderSteps.svelte';
	import OrderStatusIcon from '#lib/components/order/OrderStatusIcon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { formatDate, formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import { isClosed } from '#lib/order.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());
	const listPath = $derived(href('/account/orders'));

	const TABS: (OrderTab | null)[] = [
		null,
		'to_pay',
		'to_ship',
		'to_receive',
		'completed',
		'cancelled'
	];
	// Only tabs that wait on someone show how many orders they hold.
	const COUNTED: OrderTab[] = ['to_pay', 'to_ship', 'to_receive'];

	/** The status whose icon stands for a tab. */
	const TAB_ICON: Record<OrderTab, OrderStatus> = {
		to_pay: 'PENDING_PAYMENT',
		to_ship: 'PROCESSING',
		to_receive: 'SHIPPED',
		completed: 'COMPLETED',
		cancelled: 'CANCELLED'
	};

	const isPast = (o: Order) => o.status === 'COMPLETED' || isClosed(o.status);
	/** Orders still going come first and large; the rest is history. */
	const active = $derived(data.orders.filter((o) => !isPast(o)));
	const past = $derived(data.orders.filter(isPast));

	function tabHref(tab: OrderTab | null): string {
		const p = new URLSearchParams();
		if (tab) p.set('tab', tab);
		if (data.q) p.set('q', data.q);
		return p.size ? `${listPath}?${p}` : listPath;
	}

	function moreHref(): string {
		const p = new URLSearchParams();
		if (data.tab) p.set('tab', data.tab);
		if (data.q) p.set('q', data.q);
		p.set('page', String(data.page + 1));
		return `${listPath}?${p}`;
	}

	/** Where the order stands, in the words of its own page. */
	function headline(o: Order): string {
		const pickup = m.pickupHeadline[o.status as keyof typeof m.pickupHeadline];
		return (o.is_pickup && pickup) || m.headline[o.status];
	}
</script>

<Seo title={m.listTitle} noindex />

<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
	<h1 class="text-2xl font-semibold">{m.listTitle}</h1>
	<!-- Search, within the current tab. -->
	<form method="get" action={listPath} role="search" class="relative w-full sm:w-80">
		{#if data.tab}<input type="hidden" name="tab" value={data.tab} />{/if}
		<label for="order-search" class="sr-only">{m.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="order-search"
			name="q"
			type="search"
			value={data.q}
			maxlength={100}
			placeholder={m.searchPlaceholder}
			class="bg-card pl-9"
		/>
	</form>
</div>

<!-- One row, scrolling sideways on phones. -->
<nav aria-label={m.tabsLabel} class="mt-4 max-md:-mx-4 sm:max-md:-mx-6">
	<ul class="flex scrollbar-none gap-2 overflow-x-auto max-md:px-4 sm:max-md:px-6">
		{#each TABS as tab (tab ?? 'all')}
			<li class="shrink-0">
				<a
					href={tabHref(tab)}
					aria-current={data.tab === tab ? 'page' : undefined}
					data-sveltekit-noscroll
					class={cn(
						'flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors',
						data.tab === tab
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card hover:border-primary hover:text-primary'
					)}
				>
					{#if tab}<OrderStatusIcon status={TAB_ICON[tab]} pickup={false} class="size-4" />
					{:else}<LayoutGrid class="size-4" aria-hidden="true" />{/if}
					{tab ? m.tabs[tab] : m.tabs.all}
					{#if tab && COUNTED.includes(tab) && data.counts[tab] > 0}
						<span
							class={cn(
								'grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
								data.tab === tab ? 'bg-card text-primary' : 'bg-secondary text-primary'
							)}
						>
							{data.counts[tab]}
						</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

{#if data.orders.length === 0}
	<div
		class="mt-4 flex flex-col items-center gap-3 rounded-2xl border bg-card px-6 py-16 text-center"
	>
		<span class="grid size-16 place-items-center rounded-full bg-secondary text-primary">
			<ReceiptTextIcon class="size-8" aria-hidden="true" />
		</span>
		{#if data.q}
			<p class="mt-1 font-heading text-lg font-medium">{m.noResults}</p>
			<p class="max-w-xs text-sm text-muted-foreground">{m.noResultsHelp}</p>
		{:else if data.tab}
			<p class="mt-1 font-heading text-lg font-medium">{m.emptyTab}</p>
		{:else}
			<p class="mt-1 font-heading text-lg font-medium">{m.empty}</p>
			<p class="max-w-xs text-sm text-muted-foreground">{m.emptyHelp}</p>
			<Button href={href('/search')} class="mt-2">
				<ShoppingBagIcon aria-hidden="true" />{t().cart.startShopping}
			</Button>
		{/if}
	</div>
{:else}
	{#if active.length > 0}
		<section class="mt-6" aria-labelledby="sec-active">
			<h2 id="sec-active" class="text-lg font-semibold">{m.activeTitle}</h2>
			<ul class="mt-3 space-y-4">
				{#each active as o (o.order_no)}
					{@render activeCard(o, o.status === 'PENDING_PAYMENT')}
				{/each}
			</ul>
		</section>
	{/if}
	{#if past.length > 0}
		<section class="mt-8" aria-labelledby="sec-past">
			<h2 id="sec-past" class="text-lg font-semibold">{m.pastTitle}</h2>
			<ul class="mt-3 space-y-3">
				{#each past as o (o.order_no)}{@render pastCard(o)}{/each}
			</ul>
		</section>
	{/if}
	{#if data.hasMore}
		<div class="mt-4 text-center">
			<Button href={moreHref()} variant="outline" data-sveltekit-noscroll>{m.more}</Button>
		</div>
	{/if}
{/if}

{#snippet photo(o: Order, size: string)}
	<span class={cn('relative block shrink-0 overflow-hidden rounded-xl', size)}>
		{#if o.items[0].image_url}
			<img
				src={o.items[0].image_url}
				alt=""
				loading="lazy"
				class="size-full object-cover transition-transform duration-200 group-hover:scale-105"
			/>
		{:else}
			<span class="grid size-full place-items-center text-muted-foreground">
				<ImageIcon class="size-7" aria-hidden="true" />
			</span>
		{/if}
		{#if o.items.length > 1}
			<span
				class="absolute right-1.5 bottom-1.5 rounded-md bg-foreground px-1.5 py-0.5 text-xs font-semibold text-background"
				aria-hidden="true"
			>
				+{o.items.length - 1}
			</span>
		{/if}
	</span>
{/snippet}

{#snippet bought(o: Order)}
	<p class="line-clamp-1 font-semibold">{o.items[0].product_name}</p>
	<p class="text-muted-foreground tabular-nums">
		{[o.items[0].variant_label, m.qtyTimes(o.items[0].quantity, formatRupiah(o.items[0].price))]
			.filter(Boolean)
			.join(' · ')}
		{#if o.items.length > 1}<span class="sr-only">{m.moreItems(o.items.length - 1)}</span>{/if}
	</p>
{/snippet}

<!-- The whole card opens the order. -->
{#snippet orderLink(o: Order, text: string)}
	<a
		href={href(`/account/orders/${o.order_no}`)}
		class="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
	>
		{text}{#if text !== o.order_no}<span class="sr-only"> {o.order_no}</span>{/if}
	</a>
{/snippet}

{#snippet activeCard(o: Order, pending: boolean)}
	<li
		class={cn(
			'group relative rounded-2xl p-4 transition-shadow duration-200 hover:shadow-lg sm:p-6',
			pending ? 'bg-orange-50' : 'bg-secondary'
		)}
	>
		<div class="flex flex-wrap items-center gap-x-6 gap-y-4">
			<div class="flex min-w-0 flex-1 basis-72 items-center gap-4 sm:gap-5">
				{@render photo(o, 'size-24 bg-card sm:size-28')}
				<div class="min-w-0 text-sm">
					<h3 class="text-lg leading-snug font-semibold sm:text-xl">
						{@render orderLink(o, headline(o))}
					</h3>
					{#if pending}
						<p class="font-semibold text-promo">
							{m.payBefore(formatDateTime(o.expires_at, locale))}
						</p>
					{:else if o.cancel_request?.status === 'pending'}
						<p class="font-semibold text-promo">{m.requestPending}</p>
					{/if}
					<div class="mt-2">{@render bought(o)}</div>
					<p class="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
						<span>{o.order_no}</span><span>{formatDate(o.created_at, locale)}</span>
					</p>
				</div>
			</div>
			<div
				class="flex items-center justify-between gap-4 max-sm:w-full sm:flex-col sm:items-end sm:gap-3"
			>
				<div class="text-sm sm:text-right">
					<p class="text-muted-foreground">{m.orderTotal}</p>
					<p class="font-heading text-xl font-semibold tabular-nums">{formatRupiah(o.total)}</p>
				</div>
				{#if pending}
					<!-- The order page has the code to pay with, or asks for a method. -->
					<Button
						href={href(`/account/orders/${o.order_no}`)}
						class="relative z-10"
						aria-label="{m.pay} {o.order_no}"
					>
						{m.pay}
					</Button>
				{/if}
			</div>
		</div>
		<OrderSteps order={o} class="mt-6" />
	</li>
{/snippet}

{#snippet pastCard(o: Order)}
	<li
		class="group relative flex items-center gap-4 rounded-2xl border bg-card p-3 transition duration-200 hover:border-primary hover:shadow-md sm:gap-5 sm:pr-6"
	>
		{@render photo(o, cn('size-24 bg-muted', isClosed(o.status) && 'opacity-60 grayscale'))}
		<div
			class="flex min-w-0 flex-1 flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-6"
		>
			<div class="min-w-0">
				{@render bought(o)}
				<div class="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
					<h3 class="font-sans text-xs font-normal tracking-normal whitespace-nowrap">
						{@render orderLink(o, o.order_no)}
					</h3>
					<time datetime={o.created_at}>{formatDate(o.created_at, locale)}</time>
				</div>
			</div>
			<div
				class="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end sm:justify-center"
			>
				<span
					class={cn(
						'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
						isClosed(o.status) ? 'bg-muted text-muted-foreground' : 'bg-emerald-50 text-emerald-700'
					)}
				>
					<OrderStatusIcon status={o.status} pickup={o.is_pickup} class="size-3.5" />
					{m.status[o.status]}
				</span>
				<p class="text-base font-semibold tabular-nums">{formatRupiah(o.total)}</p>
			</div>
		</div>
	</li>
{/snippet}
