<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ImageIcon from '@lucide/svelte/icons/image';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { StockLevel, StockRow, StockSort } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import BatchesDialog from '#lib/components/stock/BatchesDialog.svelte';
	import StockAdjustDialog from '#lib/components/products/StockAdjustDialog.svelte';
	import StockHistoryDialog from '#lib/components/products/StockHistoryDialog.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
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
	import { useBranches } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { page as appPage } from '$app/state';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mi = $derived(m.inventory);

	const LIMIT = 20;
	const COLS = 9;

	let searchInput = $state('');
	let search = $state('');
	// ?level=low opens the list filtered, e.g. from the dashboard.
	const fromUrl = appPage.url.searchParams.get('level');
	let level = $state<StockLevel[]>(
		fromUrl === 'in' || fromUrl === 'low' || fromUrl === 'out' ? [fromUrl] : []
	);
	let sort = $state<StockSort>(fromUrl === 'low' || fromUrl === 'out' ? 'available' : 'name');
	// ?warehouse=<id> opens one warehouse's stock, e.g. from the warehouses page.
	const fromWarehouse = appPage.url.searchParams.get('warehouse');
	let warehouseIds = $state<string[]>(fromWarehouse ? [fromWarehouse] : []);
	let expiring = $state(false);
	const branch = new Filter(appPage.url.searchParams.get('branch'));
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

	const branches = useBranches();
	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', { branch: branch.id }],
		queryFn: () => branch.api.admin.inventory.warehouses()
	}));

	const listQ = createQuery(() => ({
		queryKey: [
			'inventory',
			'stock',
			{ search, level, sort, warehouseIds, expiring, branch: branch.id, page }
		],
		queryFn: () =>
			branch.api.admin.inventory.stock({
				search: search || undefined,
				level,
				warehouse_id: warehouseIds,
				expiring: expiring || undefined,
				sort,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const warningDays = $derived(listQ.data?.expiry_warning_days ?? 90);
	const today = todayJakarta();

	const SORTS: StockSort[] = ['name', 'available', 'value'];
	const LEVELS: StockLevel[] = ['in', 'low', 'out'];
	const levels = $derived(LEVELS.map((value) => ({ value, label: mi.levels[value] })));
	const warehouseOptions = $derived(
		(warehousesQ.data ?? []).map((w) => ({
			value: w.id,
			label: branches.place(w) + (w.is_online ? ` (${m.stock.online})` : '')
		}))
	);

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

<div class="grid grid-cols-2 gap-3 md:grid-cols-6 2xl:flex">
	<div class="relative col-span-full 2xl:flex-1">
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
	<BranchFilter
		filter={branch}
		onchange={() => {
			warehouseIds = [];
			page = 1;
		}}
		class="w-full md:col-span-2 2xl:w-44"
	/>
	<MultiSelect
		bind:value={level}
		options={levels}
		label={mi.levelFilter}
		allLabel={mi.allLevels}
		onchange={() => (page = 1)}
		class="w-full min-w-0 md:col-span-2 2xl:w-36"
	/>
	<MultiSelect
		bind:value={warehouseIds}
		options={warehouseOptions}
		label={mi.warehouseLabel}
		allLabel={mi.allWarehouses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 md:col-span-2 2xl:w-44"
	/>
	<Button
		variant={expiring ? 'secondary' : 'outline'}
		aria-pressed={expiring}
		title={mi.expiringHint(warningDays)}
		class="md:col-span-3"
		onclick={() => {
			expiring = !expiring;
			page = 1;
		}}
	>
		{mi.expiring}
	</Button>
	<label for="stock-sort" class="sr-only">{mi.sortLabel}</label>
	<select
		id="stock-sort"
		bind:value={sort}
		onchange={() => (page = 1)}
		class="{nativeSelect} w-full max-md:col-span-full md:col-span-3 2xl:w-52"
	>
		{#each SORTS as by (by)}
			<option value={by}>{mi.sortLabel}: {mi.sorts[by]}</option>
		{/each}
	</select>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="w-14"><span class="sr-only">{m.products.image}</span></Table.Head>
				<Table.Head>{mi.product}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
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
						{search || level.length || expiring || warehouseIds.length ? mi.noMatch : mi.none}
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

<StockAdjustDialog bind:open={adjustOpen} variant={target} branch={branch.id} />
<StockHistoryDialog bind:open={historyOpen} variant={target} branch={branch.id} />
<BatchesDialog bind:open={batchesOpen} variant={target} branch={branch.id} {warningDays} />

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
		<Table.Cell class="max-w-0 min-w-28 whitespace-normal sm:max-w-none">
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
			{#if s.branches.length}
				<div class="mt-1.5 xl:hidden">{@render places(s)}</div>
			{/if}
			<!-- Narrow screens: the actions column is hidden, so they sit here. -->
			<div class="mt-2 flex items-center gap-1 sm:hidden">{@render actions(s)}</div>
		</Table.Cell>
		<Table.Cell class="hidden xl:table-cell">
			{#if s.branches.length}
				{@render places(s)}
			{:else}
				<span class="text-muted-foreground">–</span>
			{/if}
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

<!-- Where it is; with one branch its number is the one of the row. -->
{#snippet places(s: StockRow)}
	<ul class="w-fit space-y-0.5 text-xs">
		{#each s.branches as b (b.branch_id)}
			<li class="flex items-baseline justify-between gap-3">
				<span class="max-w-36 truncate" title={b.branch}>{b.branch}</span>
				{#if s.branches.length > 1}
					<span class="font-medium tabular-nums">
						<span class="sr-only">{mi.available}</span>
						{formatQty(b.available, locale.current)}
					</span>
				{/if}
			</li>
		{/each}
	</ul>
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
	{#if may('stock.adjust')}
		<Button
			variant="outline"
			size="sm"
			aria-label={mi.adjustOf(stockName(s.product_name, s.variant_label))}
			onclick={() => open(s, 'adjust')}
		>
			{mi.adjust}
		</Button>
	{/if}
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
