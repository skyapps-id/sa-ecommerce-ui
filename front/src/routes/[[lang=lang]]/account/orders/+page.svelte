<script lang="ts">
	import type { Order, OrderTab } from '@sa-ecommerce/api';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import ImageIcon from '@lucide/svelte/icons/image';
	import PackageIcon from '@lucide/svelte/icons/package';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import StoreIcon from '@lucide/svelte/icons/store';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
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

	const TAB_OF: Record<Order['status'], OrderTab> = {
		PENDING_PAYMENT: 'to_pay',
		PAID: 'to_ship',
		PROCESSING: 'to_ship',
		SHIPPED: 'to_receive',
		DELIVERED: 'to_receive',
		COMPLETED: 'completed',
		EXPIRED: 'cancelled',
		CANCELLED: 'cancelled'
	};
</script>

<Seo title={m.listTitle} noindex />

<h1 class="sr-only">{m.listTitle}</h1>

<!-- Status tabs: one row, scrolling sideways on phones. -->
<nav aria-label={m.tabsLabel} class="rounded-t-xl border bg-card">
	<ul class="flex scrollbar-none overflow-x-auto">
		{#each TABS as tab (tab ?? 'all')}
			<li class="flex-1">
				<a
					href={tabHref(tab)}
					aria-current={data.tab === tab ? 'page' : undefined}
					data-sveltekit-noscroll
					class={cn(
						'flex h-12 min-w-24 items-center justify-center gap-1 border-b-2 px-3 text-sm whitespace-nowrap transition-colors',
						data.tab === tab
							? 'border-primary font-semibold text-primary'
							: 'border-transparent text-foreground hover:text-primary'
					)}
				>
					{tab ? m.tabs[tab] : m.tabs.all}
					{#if tab && COUNTED.includes(tab) && data.counts[tab] > 0}
						<span class="text-primary tabular-nums">({data.counts[tab]})</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<!-- Search, within the current tab. -->
<form method="get" action={listPath} role="search" class="relative mt-3">
	{#if data.tab}<input type="hidden" name="tab" value={data.tab} />{/if}
	<label for="order-search" class="sr-only">{m.searchLabel}</label>
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		id="order-search"
		name="q"
		type="search"
		value={data.q}
		maxlength={100}
		placeholder={m.searchPlaceholder}
		class="h-11 rounded-lg border-transparent bg-card pl-12 shadow-none md:h-10"
	/>
</form>

{#if data.orders.length === 0}
	<div class="mt-3 flex flex-col items-center gap-3 rounded-xl bg-card px-6 py-16 text-center">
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
	<ul class="mt-3 space-y-3">
		{#each data.orders as o (o.order_no)}
			{@render card(o, TAB_OF[o.status])}
		{/each}
	</ul>
	{#if data.hasMore}
		<div class="mt-4 text-center">
			<Button href={moreHref()} variant="outline" data-sveltekit-noscroll>{m.more}</Button>
		</div>
	{/if}
{/if}

{#snippet card(o: Order, tab: OrderTab)}
	<li class="overflow-hidden rounded-xl bg-card shadow-xs">
		<!-- Header: which order, and where it stands. -->
		<div
			class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-4 py-3 sm:px-6"
		>
			<div class="flex min-w-0 items-center gap-2 text-sm">
				<span class="font-semibold">{o.order_no}</span>
				<span class="text-muted-foreground">· {formatDateTime(o.created_at, locale)}</span>
			</div>
			<div class="flex items-center gap-3 text-sm">
				<span
					class={cn(
						'hidden items-center gap-1.5 sm:flex',
						tab === 'to_pay'
							? 'text-promo'
							: tab === 'cancelled'
								? 'text-muted-foreground'
								: 'text-emerald-700 dark:text-emerald-400'
					)}
				>
					{#if tab === 'to_pay'}
						<ClockIcon class="size-4" aria-hidden="true" />
						{m.payBefore(formatDateTime(o.expires_at, locale))}
					{:else if o.cancel_request?.status === 'pending'}
						<ClockIcon class="size-4" aria-hidden="true" />{m.requestPending}
					{:else if o.is_pickup && tab === 'to_ship'}
						<StoreIcon class="size-4" aria-hidden="true" />{m.pickupHint}
					{:else if tab === 'to_ship'}
						<PackageIcon class="size-4" aria-hidden="true" />{m.statusHint.to_ship}
					{:else if tab === 'to_receive'}
						<TruckIcon class="size-4" aria-hidden="true" />{m.statusHint.to_receive}
					{:else if tab === 'completed'}
						<CircleCheckIcon class="size-4" aria-hidden="true" />{m.statusHint.completed}
					{:else}
						<CircleXIcon class="size-4" aria-hidden="true" />{m.statusHint.cancelled}
					{/if}
				</span>
				<span
					class={cn(
						'border-l pl-3 font-semibold uppercase max-sm:border-0 max-sm:pl-0',
						tab === 'to_pay'
							? 'text-promo'
							: tab === 'cancelled'
								? 'text-muted-foreground'
								: 'text-primary'
					)}
				>
					{m.status[o.status]}
				</span>
			</div>
		</div>

		<!-- Items: the whole card opens the order. -->
		<a href={href(`/account/orders/${o.order_no}`)} class="block hover:bg-muted/30">
			<ul class="divide-y px-4 sm:px-6">
				{#each o.items as item (item.variant_id)}
					<li class="flex gap-3 py-3">
						<span class="block size-20 shrink-0 overflow-hidden rounded-md border bg-muted">
							{#if item.image_url}
								<img src={item.image_url} alt="" loading="lazy" class="size-full object-cover" />
							{:else}
								<span class="grid size-full place-items-center">
									<ImageIcon class="size-6 text-muted-foreground/50" aria-hidden="true" />
								</span>
							{/if}
						</span>
						<div class="min-w-0 flex-1 text-sm">
							<p class="line-clamp-2 font-medium">{item.product_name}</p>
							{#if item.variant_label}
								<p class="mt-0.5 text-muted-foreground">{item.variant_label}</p>
							{/if}
							<p class="mt-0.5">x{item.quantity}</p>
						</div>
						<p class="self-center text-sm tabular-nums">{formatRupiah(item.price)}</p>
					</li>
				{/each}
			</ul>
		</a>

		<!-- Footer: the total, and what the shopper can do next. -->
		<div class="border-t border-dashed bg-promo/3 px-4 py-4 sm:px-6">
			<p class="flex items-baseline justify-end gap-2 text-sm">
				{m.orderTotal}
				<span class="text-2xl font-semibold text-primary tabular-nums">
					{formatRupiah(o.total)}
				</span>
			</p>
			<div class="mt-3 flex flex-wrap justify-end gap-2">
				{#if tab === 'to_pay'}
					<!-- Straight to the payment page; works without JavaScript too. -->
					<form method="post" action="{href(`/account/orders/${o.order_no}`)}?/pay">
						<Button type="submit" class="min-w-36">{m.pay}</Button>
					</form>
				{/if}
				<Button href={href(`/account/orders/${o.order_no}`)} variant="outline" class="min-w-36">
					{m.detail}
				</Button>
			</div>
		</div>
	</li>
{/snippet}
