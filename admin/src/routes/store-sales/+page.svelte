<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { StorePayment, StoreSaleStatus, StoreSaleSummary } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { isOwing, STORE_PAYMENTS, storeSaleBadge } from '#lib/storesales.js';
	import { formatDate, todayJakarta } from '#lib/stock.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const ms = $derived(m.storeSales);
	const today = todayJakarta();
	const LIMIT = 20;
	const COLS = 6;
	const STATUSES: StoreSaleStatus[] = ['draft', 'posted', 'cancelled', 'voided'];

	// A reference to a return comes here with its number.
	let searchInput = $state(appPage.url.searchParams.get('search') ?? '');
	let search = $state(appPage.url.searchParams.get('search') ?? '');
	let status = $state<StoreSaleStatus[]>([]);
	let method = $state<StorePayment[]>([]);
	let owing = $state(false);
	let from = $state('');
	let to = $state('');
	const branch = new Filter(appPage.url.searchParams.get('branch'));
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

	const listQ = createQuery(() => ({
		queryKey: [
			'store-sales',
			'list',
			{ search, status, method, owing, from, to, branch: branch.id, page }
		],
		queryFn: () =>
			branch.api.admin.storeSales.list({
				search: search || undefined,
				status,
				payment_method: method,
				owing: owing || undefined,
				from: from || undefined,
				to: to || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const filtered = $derived(
		!!(search || status.length || method.length || owing || from || to || branch.id)
	);
</script>

<PageHeader title={ms.title} description={ms.description}>
	{#snippet actions()}
		{#if may('store_sale.manage')}
			<Button href="/store-sales/new{branch.query}"><PlusIcon aria-hidden="true" />{ms.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-5 2xl:flex">
	<div class="relative col-span-full 2xl:flex-1">
		<label for="sale-search" class="sr-only">{ms.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="sale-search"
			type="search"
			bind:value={searchInput}
			placeholder={ms.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full 2xl:w-44" />
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: ms.status[value] }))}
		label={m.common.status}
		allLabel={ms.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 2xl:w-44"
	/>
	<MultiSelect
		bind:value={method}
		options={STORE_PAYMENTS.map((value) => ({ value, label: ms.methods[value] }))}
		label={ms.payment}
		allLabel={ms.allMethods}
		onchange={() => (page = 1)}
		class="w-full min-w-0 2xl:w-44"
	/>
	<Button
		variant={owing ? 'default' : 'outline'}
		aria-pressed={owing}
		onclick={() => {
			owing = !owing;
			page = 1;
		}}
	>
		{ms.owing}
	</Button>
	<DateRangeFilter
		bind:from
		bind:to
		label={m.finance.tx.period}
		onchange={() => (page = 1)}
		class="min-w-0 max-lg:col-span-full 2xl:w-64"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{ms.number}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{ms.date}</Table.Head>
				<Table.Head class="hidden md:table-cell">{ms.customer}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="text-right">{ms.total}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{ms.payment}</Table.Head>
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
						{filtered ? ms.noMatch : ms.empty}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as s (s.id)}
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

{#snippet row(s: StoreSaleSummary)}
	<Table.Row class="relative">
		<Table.Cell class="whitespace-normal">
			<a
				href="/store-sales/{s.id}"
				class="font-mono font-medium after:absolute after:inset-0 hover:underline"
			>
				{s.number ?? m.stockDocs.draftNumber}
			</a>
			<span class="ml-2">
				<Badge variant={isOwing(s) ? 'warning' : storeSaleBadge[s.status]}>
					{isOwing(s) ? ms.owing : ms.status[s.status]}
				</Badge>
			</span>
			<p class="mt-0.5 text-xs text-muted-foreground md:hidden">
				{[s.buyer_name, ms.linesN(s.lines)].filter(Boolean).join(' · ')}
			</p>
			<p class="mt-0.5 text-xs text-muted-foreground sm:hidden">
				{formatDate(s.business_date, locale.current)}
			</p>
			<BranchName name={s.branch} class="mt-0.5 xl:hidden" />
			<p class="mt-0.5 text-xs text-muted-foreground lg:hidden">{ms.methods[s.payment_method]}</p>
		</Table.Cell>
		<Table.Cell class="hidden whitespace-nowrap sm:table-cell">
			{formatDate(s.business_date, locale.current)}
		</Table.Cell>
		<Table.Cell class="hidden whitespace-normal md:table-cell">
			{s.buyer_name || '-'}
			<p class="text-xs text-muted-foreground">{ms.linesN(s.lines)} · {s.created_name}</p>
		</Table.Cell>
		<Table.Cell class="hidden whitespace-normal xl:table-cell">{s.branch}</Table.Cell>
		<Table.Cell class="text-right whitespace-nowrap tabular-nums">
			<span class="font-medium">{formatRupiah(s.total_amount)}</span>
			{#if Number(s.returned_amount)}
				<p class="text-xs text-muted-foreground">{ms.returned} {formatRupiah(s.returned_amount)}</p>
			{/if}
			{#if isOwing(s)}
				<p class="text-xs text-warning-text">{ms.owedN(formatRupiah(s.owed_amount))}</p>
			{/if}
		</Table.Cell>
		<Table.Cell class="hidden lg:table-cell">
			{ms.methods[s.payment_method]}
			{#if isOwing(s) && s.due_date}
				<p class={cn('text-xs text-muted-foreground', s.due_date < today && 'text-destructive')}>
					{ms.dueDate}
					{formatDate(s.due_date, locale.current)}
				</p>
			{/if}
		</Table.Cell>
	</Table.Row>
{/snippet}
