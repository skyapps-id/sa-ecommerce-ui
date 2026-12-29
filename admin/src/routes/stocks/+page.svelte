<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ImageIcon from '@lucide/svelte/icons/image';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { StockLevel, StockRow, StockSort } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import InventoryTabs from '#lib/components/stock/InventoryTabs.svelte';
	import BatchesDialog from '#lib/components/stock/BatchesDialog.svelte';
	import StockAdjustDialog from '#lib/components/products/StockAdjustDialog.svelte';
	import StockHistoryDialog from '#lib/components/products/StockHistoryDialog.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import type { StockTarget } from '#lib/products.js';
	import {
		expiryState,
		formatCost,
		formatDate,
		formatQty,
		nativeSelect,
		stockLevel,
		stockName,
		stockTargetOf,
		todayJakarta
	} from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';
	import { page as appPage } from '$app/state';

	const m = $derived(t());
	const mi = $derived(m.inventory);

	const LIMIT = 20;
	const COLS = 8;

	let searchInput = $state('');
	let search = $state('');
	// ?level=low opens the list filtered, e.g. from the dashboard.
	const fromUrl = appPage.url.searchParams.get('level');
	let level = $state<StockLevel | ''>(
		fromUrl === 'in' || fromUrl === 'low' || fromUrl === 'out' ? fromUrl : ''
	);
	let sort = $state<StockSort>(fromUrl === 'low' || fromUrl === 'out' ? 'available' : 'name');
	// ?warehouse=<id> opens one warehouse's stock, e.g. from the warehouses page.
	let warehouseId = $state(appPage.url.searchParams.get('warehouse') ?? '');
	let expiring = $state(false);
	let page = $state(1);

	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => {
			if (value !== search) {
				search = value;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses'],
		queryFn: () => api.admin.inventory.warehouses()
	}));
	const warehouses = $derived(warehousesQ.data ?? []);

	const listQ = createQuery(() => ({
		queryKey: ['inventory', 'stock', { search, level, sort, warehouseId, expiring, page }],
		queryFn: () =>
			api.admin.inventory.stock({
				search: search || undefined,
				level: level || undefined,
				warehouse_id: warehouseId || undefined,
				expiring: expiring || undefined,
				sort,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const counts = $derived(listQ.data?.counts);
	const warningDays = $derived(listQ.data?.expiry_warning_days ?? 90);
	const today = todayJakarta();

	const levels = $derived<{ value: StockLevel | ''; label: string; count?: number }[]>([
		{ value: '', label: mi.levels.all, count: counts?.all },
		{ value: 'in', label: mi.levels.in, count: counts?.in },
		{ value: 'low', label: mi.levels.low, count: counts?.low },
		{ value: 'out', label: mi.levels.out, count: counts?.out }
	]);

	let target = $state<StockTarget | null>(null);
	let adjustOpen = $state(false);
	let historyOpen = $state(false);
	let batchesOpen = $state(false);

	function open(s: StockRow, which: 'adjust' | 'history' | 'batches') {
		target = stockTargetOf(s);
		if (which === 'adjust') adjustOpen = true;
		else if (which === 'history') historyOpen = true;
		else batchesOpen = true;
	}
</script>

<PageHeader title={mi.title} description={mi.description} />

<InventoryTabs />

<div class="flex flex-wrap items-center gap-3">
	<div class="relative w-full sm:max-w-xs">
		<label for="stock-search" class="sr-only">{mi.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="stock-search"
			type="search"
			bind:value={searchInput}
			placeholder={mi.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<label for="stock-warehouse" class="sr-only">{mi.warehouseLabel}</label>
	<select
		id="stock-warehouse"
		bind:value={warehouseId}
		onchange={() => (page = 1)}
		class="{nativeSelect} w-full sm:w-auto"
	>
		<option value="">{mi.allWarehouses}</option>
		{#each warehouses as w (w.id)}
			<option value={w.id}>{w.name}{w.is_online ? ` (${m.stock.online})` : ''}</option>
		{/each}
	</select>
	<div class="flex flex-wrap gap-1" role="radiogroup" aria-label={mi.levelFilter}>
		{#each levels as f (f.value)}
			<Button
				variant={level === f.value ? 'secondary' : 'ghost'}
				size="sm"
				role="radio"
				aria-checked={level === f.value}
				title={f.value === 'low' ? mi.lowHint : undefined}
				onclick={() => {
					level = f.value;
					page = 1;
				}}
			>
				{f.label}
				{#if f.count !== undefined}
					<span
						class={cn(
							'rounded-full px-1.5 text-xs tabular-nums',
							f.value === 'out' && f.count > 0
								? 'bg-destructive/10 text-destructive'
								: f.value === 'low' && f.count > 0
									? 'bg-warning/10 text-warning-text'
									: 'bg-muted text-muted-foreground'
						)}
					>
						{f.count}
					</span>
				{/if}
			</Button>
		{/each}
		<Button
			variant={expiring ? 'secondary' : 'ghost'}
			size="sm"
			aria-pressed={expiring}
			title={mi.expiringHint(warningDays)}
			onclick={() => {
				expiring = !expiring;
				page = 1;
			}}
		>
			{mi.expiring}
		</Button>
	</div>
	<div class="flex items-center gap-2 sm:ml-auto">
		<label for="stock-sort" class="text-sm text-muted-foreground">{mi.sortLabel}</label>
		<select id="stock-sort" bind:value={sort} onchange={() => (page = 1)} class={nativeSelect}>
			<option value="name">{mi.sorts.name}</option>
			<option value="available">{mi.sorts.available}</option>
			<option value="value">{mi.sorts.value}</option>
		</select>
	</div>
</div>

<div
	class="flex items-baseline justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-xs"
>
	<span class="text-sm text-muted-foreground">{mi.totalValue}</span>
	{#if listQ.data}
		<span class="text-lg font-semibold tabular-nums">
			{formatCost(listQ.data.total_value, locale.current)}
		</span>
	{:else}
		<Skeleton class="h-6 w-32" />
	{/if}
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="w-14"><span class="sr-only">{m.products.image}</span></Table.Head>
				<Table.Head>{mi.product}</Table.Head>
				<Table.Head class="hidden text-right md:table-cell">{mi.onHand}</Table.Head>
				<Table.Head class="hidden text-right md:table-cell" title={mi.reservedHint}>
					{mi.reserved}
				</Table.Head>
				<Table.Head class="text-right">{mi.available}</Table.Head>
				<Table.Head class="hidden text-right lg:table-cell">{mi.avgCost}</Table.Head>
				<Table.Head class="hidden text-right md:table-cell">{mi.value}</Table.Head>
				<Table.Head class="hidden sm:table-cell">
					<span class="sr-only">{m.common.actions}</span>
				</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 6 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-10 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							{m.common.retry}
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{search || level || expiring || warehouseId ? mi.noMatch : mi.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as s (s.variant_id)}
					{@render row(s)}
				{/each}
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
		disabled={!hasMore}
		onclick={() => (page += 1)}
		aria-label={m.common.nextPage}
	>
		<ChevronRightIcon aria-hidden="true" />
	</Button>
</nav>

<StockAdjustDialog bind:open={adjustOpen} variant={target} />
<StockHistoryDialog bind:open={historyOpen} variant={target} />
<BatchesDialog bind:open={batchesOpen} variant={target} {warningDays} />

{#snippet row(s: StockRow)}
	<Table.Row class={cn(!s.is_active && 'text-muted-foreground')}>
		<Table.Cell>
			<div class="flex size-10 items-center justify-center overflow-hidden rounded-md bg-muted">
				{#if s.image_url}
					<img src={s.image_url} alt="" class="size-full bg-white object-cover" loading="lazy" />
				{:else}
					<ImageIcon class="size-4 text-muted-foreground" aria-hidden="true" />
				{/if}
			</div>
		</Table.Cell>
		<Table.Cell class="max-w-0 min-w-40 whitespace-normal sm:max-w-none">
			<a href="/products/{s.product_id}" class="font-medium hover:underline">{s.product_name}</a>
			<p class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
				{#if s.variant_label}<span class="text-foreground/80">{s.variant_label}</span>{/if}
				<span class="font-mono">{s.sku}</span>
				{#if s.lot_tracked}<Badge variant="outline">{mi.badgeLot}</Badge>{/if}
				{#if s.cost_method === 'fifo'}<Badge variant="outline">{mi.badgeFifo}</Badge>{/if}
				{#if s.nearest_expiry}
					{@render expiry(s.nearest_expiry)}
				{/if}
				{#if s.product_status !== 'active'}
					<Badge variant="muted">{m.products.status[s.product_status]}</Badge>
				{/if}
				{#if !s.is_active}
					<Badge variant="muted">{mi.variantOff}</Badge>
				{/if}
			</p>
			<!-- Narrow screens: the actions column is hidden, so they sit here. -->
			<div class="mt-2 flex items-center gap-1 sm:hidden">{@render actions(s)}</div>
		</Table.Cell>
		<Table.Cell class="hidden text-right tabular-nums md:table-cell">
			{formatQty(s.on_hand, locale.current)}
		</Table.Cell>
		<Table.Cell
			class={cn(
				'hidden text-right tabular-nums md:table-cell',
				Number(s.reserved) > 0 ? 'font-medium text-warning-text' : 'text-muted-foreground'
			)}
		>
			{formatQty(s.reserved, locale.current)}
		</Table.Cell>
		<Table.Cell class="text-right">
			<div class="flex items-center justify-end gap-2">
				{#if stockLevel(s.available, s.min_stock) === 'out'}
					<Badge variant="destructive">{mi.badgeOut}</Badge>
				{:else if stockLevel(s.available, s.min_stock) === 'low'}
					<Badge variant="warning">{mi.badgeLow}</Badge>
				{/if}
				<span class="text-base font-semibold tabular-nums">
					{formatQty(s.available, locale.current)}
				</span>
				<span class="text-xs text-muted-foreground">{s.unit_code}</span>
			</div>
			<p class="mt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums md:hidden">
				{mi.breakdown(formatQty(s.on_hand, locale.current), formatQty(s.reserved, locale.current))}
			</p>
			<p class="mt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums md:hidden">
				{formatCost(s.value, locale.current)}
			</p>
		</Table.Cell>
		<Table.Cell class="hidden text-right text-muted-foreground tabular-nums lg:table-cell">
			{Number(s.avg_cost) > 0 ? formatCost(s.avg_cost, locale.current) : '–'}
		</Table.Cell>
		<Table.Cell class="hidden text-right tabular-nums md:table-cell">
			{formatCost(s.value, locale.current)}
		</Table.Cell>
		<Table.Cell class="hidden w-0 sm:table-cell">
			<div class="flex items-center justify-end gap-1">{@render actions(s)}</div>
		</Table.Cell>
	</Table.Row>
{/snippet}

{#snippet expiry(date: string)}
	{#if expiryState(date, today, 0) === 'expired'}
		<Badge variant="destructive">{mi.expiresOn(formatDate(date, locale.current))}</Badge>
	{:else if expiryState(date, today, warningDays) === 'soon'}
		<Badge variant="warning">{mi.expiresOn(formatDate(date, locale.current))}</Badge>
	{:else}
		<span>{mi.expiresOn(formatDate(date, locale.current))}</span>
	{/if}
{/snippet}

{#snippet actions(s: StockRow)}
	<Button
		variant="outline"
		size="sm"
		aria-label={mi.adjustOf(stockName(s.product_name, s.variant_label))}
		onclick={() => open(s, 'adjust')}
	>
		{mi.adjust}
	</Button>
	<Button
		variant="ghost"
		size="icon-sm"
		class="text-muted-foreground"
		title={m.stockHistory.title}
		aria-label={m.stockHistory.open(stockName(s.product_name, s.variant_label))}
		onclick={() => open(s, 'history')}
	>
		<HistoryIcon aria-hidden="true" />
	</Button>
	{#if s.lot_tracked}
		<Button
			variant="ghost"
			size="icon-sm"
			class="text-muted-foreground"
			title={mi.batches}
			aria-label={mi.batchesOf(stockName(s.product_name, s.variant_label))}
			onclick={() => open(s, 'batches')}
		>
			<LayersIcon aria-hidden="true" />
		</Button>
	{/if}
{/snippet}
