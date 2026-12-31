<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { LedgerRow, MovementType } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { formatCost, formatQty, formatSigned, nativeSelect } from '#lib/stock.js';
	import { docHref } from '#lib/stockdocs.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mi = $derived(m.inventory);
	const mh = $derived(m.stockHistory);

	const LIMIT = 30;
	const COLS = 7;
	const TYPES: MovementType[] = [
		'receipt',
		'issue',
		'adjustment',
		'transfer_in',
		'transfer_out',
		'return_in',
		'return_out',
		'reversal'
	];

	let searchInput = $state('');
	let search = $state('');
	let type = $state<MovementType | ''>('');
	let warehouseId = $state('');
	let from = $state('');
	let to = $state('');
	const branch = new Filter();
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
			'ledger',
			{ search, type, warehouseId, from, to, branch: branch.id, page }
		],
		queryFn: () =>
			branch.api.admin.inventory.ledger({
				search: search || undefined,
				type: type || undefined,
				warehouse_id: warehouseId || undefined,
				from: from || undefined,
				to: to || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const filtered = $derived(!!(search || type || warehouseId || from || to || branch.param));
	const reset = () => (page = 1);
</script>

<PageHeader title={mi.ledgerTitle} description={mi.ledgerDescription} />

<div
	class="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.3fr)] 2xl:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))_minmax(0,1.3fr)]"
>
	<div class="relative max-2xl:col-span-full">
		<label for="ledger-search" class="sr-only">{mi.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="ledger-search"
			type="search"
			bind:value={searchInput}
			placeholder={mi.ledgerSearchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter
		filter={branch}
		onchange={() => {
			warehouseId = '';
			reset();
		}}
		class="w-full"
	/>
	<label for="ledger-type" class="sr-only">{mi.typeLabel}</label>
	<select
		id="ledger-type"
		bind:value={type}
		onchange={reset}
		class="{nativeSelect} w-full min-w-0 truncate"
	>
		<option value="">{mi.allTypes}</option>
		{#each TYPES as ty (ty)}
			<option value={ty}>{mh.types[ty]}</option>
		{/each}
	</select>
	<label for="ledger-warehouse" class="sr-only">{mi.warehouseLabel}</label>
	<select
		id="ledger-warehouse"
		bind:value={warehouseId}
		onchange={reset}
		class="{nativeSelect} w-full min-w-0 truncate"
	>
		<option value="">{mi.allWarehouses}</option>
		{#each warehousesQ.data ?? [] as w (w.id)}
			<option value={w.id}>{branches.place(w)}</option>
		{/each}
	</select>
	<DateRangeFilter bind:from bind:to label={m.finance.tx.period} onchange={reset} class="min-w-0" />
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="hidden md:table-cell">{mi.time}</Table.Head>
				<Table.Head>{mi.product}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mi.document}</Table.Head>
				<Table.Head class="text-right">{mi.qty}</Table.Head>
				<Table.Head class="hidden text-right lg:table-cell">{mi.cost}</Table.Head>
				<Table.Head class="hidden text-right md:table-cell">{mi.balance}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 8 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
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
						{filtered ? mi.ledgerNoMatch : mi.ledgerNone}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as r (r.id)}
					{@render row(r)}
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

{#snippet docLink(r: LedgerRow)}
	{#if r.reference_number}
		{#if docHref(r.reference_type, r.reference_id, r.reference_number)}
			<a
				href={docHref(r.reference_type, r.reference_id, r.reference_number)}
				class="font-mono text-primary hover:underline"
			>
				{r.reference_number}
			</a>
		{:else}
			<span class="font-mono">{r.reference_number}</span>
		{/if}
	{/if}
{/snippet}

{#snippet row(r: LedgerRow)}
	<Table.Row>
		<Table.Cell class="hidden text-sm whitespace-nowrap text-muted-foreground md:table-cell">
			{formatDateTime(r.occurred_at, locale.current)}
			<p class="text-xs">{r.warehouse_name}</p>
		</Table.Cell>
		<Table.Cell class="max-w-0 min-w-40 whitespace-normal sm:max-w-none">
			<a href="/products/{r.product_id}" class="font-medium hover:underline">{r.product_name}</a>
			<p class="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
				{#if r.variant_label}<span class="text-foreground/80">{r.variant_label}</span>{/if}
				<span class="font-mono">{r.sku}</span>
				{#if r.batch_code}<span class="font-mono">· {r.batch_code}</span>{/if}
			</p>
			<p class="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground sm:hidden">
				<span>{mh.types[r.movement_type]}</span>
				{@render docLink(r)}
			</p>
			<p class="mt-0.5 text-xs text-muted-foreground md:hidden">
				{formatDateTime(r.occurred_at, locale.current)} · {r.warehouse_name}
			</p>
			<BranchName name={r.branch} class="mt-0.5 xl:hidden" />
		</Table.Cell>
		<Table.Cell class="hidden whitespace-normal xl:table-cell">{r.branch}</Table.Cell>
		<Table.Cell class="hidden text-sm sm:table-cell">
			<p>{mh.types[r.movement_type]}</p>
			<p class="text-xs text-muted-foreground">
				{@render docLink(r)}
				{#if r.notes}<span class="block truncate" title={r.notes}>{r.notes}</span>{/if}
			</p>
		</Table.Cell>
		<Table.Cell class="text-right whitespace-nowrap">
			<span
				class={cn(
					'font-semibold tabular-nums',
					Number(r.qty_base) > 0 ? 'text-success-text' : 'text-destructive'
				)}
			>
				{formatSigned(r.qty_base, locale.current)}
			</span>
			<span class="text-xs text-muted-foreground">{r.unit_code}</span>
			<p class="text-xs text-muted-foreground tabular-nums md:hidden">
				{mh.balance(formatQty(r.balance_after, locale.current))}
			</p>
		</Table.Cell>
		<Table.Cell class="hidden text-right text-muted-foreground tabular-nums lg:table-cell">
			{formatCost(r.unit_cost, locale.current)}
		</Table.Cell>
		<Table.Cell class="hidden text-right tabular-nums md:table-cell">
			{formatQty(r.balance_after, locale.current)}
		</Table.Cell>
	</Table.Row>
{/snippet}
