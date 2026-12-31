<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { DocStatus, StockDocSummary } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import ImportButton from '#lib/components/ImportButton.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { docBadge, formatDate, nativeSelect } from '#lib/stock.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		kind: 'adjustments' | 'opnames' | 'transfers';
		title: string;
		description: string;
		addLabel: string;
		/** Opens a create dialog; without it the add button goes to `${base}/new`. */
		onadd?: (branch: string) => void;
	}

	let { kind, title, description, addLabel, onadd }: Props = $props();
	const m = $derived(t());
	const md = $derived(m.stockDocs);
	const base = $derived(`/stock-${kind}`);
	const MANAGE = {
		adjustments: 'stock.adjust',
		opnames: 'stock.opname',
		transfers: 'stock.transfer'
	};

	const LIMIT = 20;
	const COLS = 6;
	const STATUSES: DocStatus[] = ['draft', 'posted', 'cancelled'];

	let searchInput = $state('');
	let search = $state('');
	let status = $state<DocStatus[]>([]);
	let warehouseId = $state('');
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
		queryKey: ['inventory', kind, { search, status, warehouseId, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.stockDocs[kind].list({
				search: search || undefined,
				status,
				warehouse_id: warehouseId || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const filtered = $derived(!!(search || status.length || warehouseId || branch.id));
	/** A transfer between branches names both. */
	const branchOf = (d: StockDocSummary) =>
		d.dest_branch && d.dest_branch !== d.branch
			? m.transfers.route(d.branch, d.dest_branch)
			: d.branch;
</script>

<PageHeader {title} {description}>
	{#snippet actions()}
		{#if !may(MANAGE[kind])}
			<!-- Only looking. -->
		{:else}
			{#if kind !== 'transfers'}<ImportButton kind="stock-{kind}" />{/if}
			{#if onadd}
				<Button onclick={() => onadd(branch.id)}><PlusIcon aria-hidden="true" />{addLabel}</Button>
			{:else}
				<Button href="{base}/new{branch.query}"><PlusIcon aria-hidden="true" />{addLabel}</Button>
			{/if}
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:flex">
	<div class="relative col-span-full xl:flex-1">
		<label for="doc-search" class="sr-only">{md.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="doc-search"
			type="search"
			bind:value={searchInput}
			placeholder={md.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter
		filter={branch}
		onchange={() => {
			warehouseId = '';
			page = 1;
		}}
		class="w-full xl:w-44"
	/>
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: md.status[value] }))}
		label={md.statusLabel}
		allLabel={md.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 xl:w-44"
	/>
	<label for="doc-warehouse" class="sr-only">{md.warehouse}</label>
	<select
		id="doc-warehouse"
		bind:value={warehouseId}
		onchange={() => (page = 1)}
		class={cn(nativeSelect, 'w-full min-w-0 truncate max-md:col-span-full xl:w-56')}
	>
		<option value="">{m.inventory.allWarehouses}</option>
		{#each warehousesQ.data ?? [] as w (w.id)}<option value={w.id}>
				{branches.place(w)}
			</option>{/each}
	</select>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{md.number}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{md.date}</Table.Head>
				<Table.Head>{md.warehouse}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden text-right md:table-cell">{md.lines}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{md.createdBy}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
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
						{filtered ? md.noMatch : md.empty}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as d (d.id)}
					{@render row(d)}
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

{#snippet row(d: StockDocSummary)}
	<Table.Row class="relative">
		<Table.Cell>
			<a
				href="{base}/{d.id}"
				class="font-mono font-medium after:absolute after:inset-0 hover:underline"
			>
				{d.number ?? md.draftNumber}
			</a>
			<span class="ml-2"><Badge variant={docBadge[d.status]}>{md.status[d.status]}</Badge></span>
			{#if d.notes}
				<p class="mt-0.5 max-w-52 truncate text-xs text-muted-foreground sm:max-w-64">{d.notes}</p>
			{/if}
			<p class="mt-0.5 text-xs text-muted-foreground sm:hidden">
				{formatDate(d.business_date, locale.current)} · {md.linesN(d.lines)}
			</p>
		</Table.Cell>
		<Table.Cell class="hidden whitespace-nowrap sm:table-cell">
			{formatDate(d.business_date, locale.current)}
		</Table.Cell>
		<Table.Cell class="whitespace-normal">
			{d.dest ? m.transfers.route(d.warehouse, d.dest) : d.warehouse}
			<BranchName name={branchOf(d)} class="mt-0.5 xl:hidden" />
		</Table.Cell>
		<Table.Cell class="hidden whitespace-normal xl:table-cell">{branchOf(d)}</Table.Cell>
		<Table.Cell class="hidden text-right tabular-nums md:table-cell">{d.lines}</Table.Cell>
		<Table.Cell class="hidden text-muted-foreground lg:table-cell">{d.created_name}</Table.Cell>
	</Table.Row>
{/snippet}
