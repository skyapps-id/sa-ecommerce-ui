<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import SearchIcon from '@lucide/svelte/icons/search';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { MarketplaceOrderStatus, MarketplaceOrderSummary } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import OrderBadges from '#lib/components/marketplace/OrderBadges.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { MARKET_STATUSES, needsOf } from '#lib/marketplace.js';
	import { nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mo = $derived(m.marketplace.orders);
	const LIMIT = 20;
	const COLS = 5;

	const asked = appPage.url.searchParams;
	let searchInput = $state(asked.get('search') ?? '');
	let search = $state(asked.get('search') ?? '');
	let status = $state<MarketplaceOrderStatus[]>([]);
	let attention = $state(asked.get('attention') === 'true');
	let shopId = $state('');
	let from = $state('');
	let to = $state('');
	let page = $state(1);

	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const shopsQ = createQuery(() => ({
		queryKey: ['marketplace', 'shops'],
		queryFn: () => api.admin.marketplace.shops()
	}));
	const shops = $derived(shopsQ.data ?? []);

	const listQ = createQuery(() => ({
		queryKey: ['marketplace', 'orders', { search, status, attention, shopId, from, to, page }],
		queryFn: () =>
			api.admin.marketplace.orders({
				search: search || undefined,
				status,
				attention: attention || undefined,
				shop_id: shopId || undefined,
				from: from || undefined,
				to: to || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData,
		// They come in by themselves.
		refetchInterval: 10_000
	}));
	const rows = $derived(listQ.data?.items ?? []);
	const waiting = $derived(listQ.data?.attention ?? 0);
	const filtered = $derived(!!(search || status.length || attention || shopId || from || to));
	const things = (o: MarketplaceOrderSummary) => {
		const [l, ...more] = o.lines;
		if (!l) return '';
		const text = `${l.qty}× ${[l.name, l.variation].filter(Boolean).join(' · ')}`;
		return more.length ? `${text} ${mo.moreN(more.length)}` : text;
	};
</script>

<div class="grid grid-cols-2 gap-3 xl:flex">
	<div class="relative col-span-full xl:flex-1">
		<label for="market-search" class="sr-only">{mo.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="market-search"
			type="search"
			bind:value={searchInput}
			placeholder={mo.search}
			class="pl-8"
		/>
	</div>
	{#if shops.length > 1}
		<Label for="market-shop" class="sr-only">{mo.shop}</Label>
		<select
			id="market-shop"
			bind:value={shopId}
			onchange={() => (page = 1)}
			class="{nativeSelect} max-xl:col-span-full xl:w-48"
		>
			<option value="">{m.marketplace.products.allShops}</option>
			{#each shops as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
		</select>
	{/if}
	<MultiSelect
		bind:value={status}
		options={MARKET_STATUSES.map((value) => ({ value, label: mo.status[value] }))}
		label={m.common.status}
		allLabel={mo.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 xl:w-44"
	/>
	<Button
		variant={attention ? 'default' : 'outline'}
		aria-pressed={attention}
		onclick={() => {
			attention = !attention;
			page = 1;
		}}
	>
		{mo.attention}{waiting ? ` (${waiting})` : ''}
	</Button>
	<DateRangeFilter
		bind:from
		bind:to
		label={m.finance.tx.period}
		onchange={() => (page = 1)}
		class="col-span-full min-w-0 xl:w-64"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mo.number}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mo.items}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{mo.date}</Table.Head>
				<Table.Head class="text-right">{mo.total}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mo.payout}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length}
				{#each rows as o (o.id)}{@render row(o)}{/each}
			{:else}
				<TableState
					cols={COLS}
					pending={listQ.isPending}
					error={listQ.error}
					empty={filtered ? mo.noMatch : mo.empty}
				/>
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<nav aria-label={m.common.pagination} class="flex items-center justify-end gap-2">
	<span class="text-muted-foreground">{m.common.page(page)}</span>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={page === 1}
		onclick={() => (page -= 1)}
		aria-label={m.common.previousPage}
	>
		<ChevronLeftIcon aria-hidden="true" />
	</Button>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={!listQ.data?.has_more}
		onclick={() => (page += 1)}
		aria-label={m.common.nextPage}
	>
		<ChevronRightIcon aria-hidden="true" />
	</Button>
</nav>

{#snippet row(o: MarketplaceOrderSummary)}
	{const needs = $derived(needsOf(o))}
	<Table.Row class="relative">
		<Table.Cell class="align-top whitespace-normal">
			<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
				<a
					href="/marketplace/orders/{o.id}"
					class="font-mono font-medium after:absolute after:inset-0 hover:underline"
				>
					{o.number}
				</a>
				<OrderBadges order={o} />
			</div>
			<p class="mt-0.5 text-xs text-muted-foreground">
				{[o.buyer, shops.length > 1 ? o.shop : ''].filter(Boolean).join(' · ')}
			</p>
			{#if needs.length}
				<p class="mt-1 flex items-start gap-1 text-xs font-medium text-warning-text">
					<TriangleAlertIcon class="mt-0.5 size-3 shrink-0" aria-hidden="true" />
					{needs.map((n) => mo.needs[n]).join(', ')}
				</p>
			{:else if o.hold === 'external'}
				<p class="mt-1 text-xs text-muted-foreground">{mo.external}</p>
			{/if}
			<p class="mt-1 line-clamp-2 text-xs md:hidden">{things(o)}</p>
			<p class="mt-0.5 text-xs text-muted-foreground lg:hidden">
				{formatDateTime(o.ordered_at, locale.current)}
			</p>
		</Table.Cell>
		<Table.Cell class="hidden max-w-80 align-top whitespace-normal md:table-cell">
			<span class="line-clamp-2">{things(o)}</span>
		</Table.Cell>
		<Table.Cell class="hidden align-top whitespace-nowrap lg:table-cell">
			{formatDateTime(o.ordered_at, locale.current)}
		</Table.Cell>
		<Table.Cell class="text-right align-top font-medium whitespace-nowrap tabular-nums">
			{formatRupiah(o.total)}
			<p class="text-xs font-normal text-muted-foreground sm:hidden">
				{o.payout === null ? '' : `${mo.payout} ${formatRupiah(o.payout)}`}
			</p>
		</Table.Cell>
		<Table.Cell class="hidden text-right align-top whitespace-nowrap tabular-nums sm:table-cell">
			{#if o.payout !== null}
				{formatRupiah(o.payout)}
			{:else}
				<span class="text-muted-foreground">
					{o.status === 'cancelled' || o.status === 'unpaid' ? '-' : mo.notSettled}
				</span>
			{/if}
		</Table.Cell>
	</Table.Row>
{/snippet}
