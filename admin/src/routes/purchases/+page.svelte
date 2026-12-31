<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PayStatus, PurchaseStatus, PurchaseSummary } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { payBadge, purchaseBadge } from '#lib/purchasing.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.purchasing);
	const LIMIT = 20;
	const COLS = 6;
	const STATUSES: PurchaseStatus[] = ['draft', 'posted', 'cancelled', 'voided'];
	const PAY: PayStatus[] = ['unpaid', 'partial', 'paid'];
	const today = todayJakarta();

	let searchInput = $state('');
	let search = $state('');
	let status = $state<PurchaseStatus[]>([]);
	let payStatus = $state<PayStatus[]>([]);
	let supplierId = $state(appPage.url.searchParams.get('supplier') ?? '');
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

	const suppliersQ = createQuery(() => ({
		queryKey: ['purchasing', 'suppliers', 'all'],
		queryFn: () => api.admin.purchasing.suppliers.list({ limit: 100 })
	}));

	const listQ = createQuery(() => ({
		queryKey: [
			'purchasing',
			'purchases',
			{ search, status, payStatus, supplierId, branch: branch.id, page }
		],
		queryFn: () =>
			branch.api.admin.purchasing.purchases.list({
				search: search || undefined,
				status,
				pay_status: payStatus,
				supplier_id: supplierId || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const filtered = $derived(
		!!(search || status.length || payStatus.length || supplierId || branch.id)
	);
</script>

<PageHeader title={mp.title} description={mp.description}>
	{#snippet actions()}
		{#if may('purchase.manage')}
			<Button href="/purchases/new{branch.query}"><PlusIcon aria-hidden="true" />{mp.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:flex">
	<div class="relative col-span-full 2xl:flex-1">
		<label for="pur-search" class="sr-only">{mp.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="pur-search"
			type="search"
			bind:value={searchInput}
			placeholder={mp.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full 2xl:w-44" />
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: mp.status[value] }))}
		label={m.common.status}
		allLabel={mp.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 2xl:w-44"
	/>
	<MultiSelect
		bind:value={payStatus}
		options={PAY.map((value) => ({ value, label: mp.payStatus[value] }))}
		label={mp.paymentType}
		allLabel={mp.allPayStatus}
		onchange={() => (page = 1)}
		class="w-full min-w-0 2xl:w-44"
	/>
	<label for="pur-supplier" class="sr-only">{mp.supplier}</label>
	<select
		id="pur-supplier"
		bind:value={supplierId}
		onchange={() => (page = 1)}
		class={cn(nativeSelect, 'w-full min-w-0 truncate 2xl:w-52')}
	>
		<option value="">{mp.allSuppliers}</option>
		{#each suppliersQ.data?.list ?? [] as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
	</select>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mp.number}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mp.date}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mp.supplier}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="text-right">{mp.total}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{mp.paymentType}</Table.Head>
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
						{filtered ? mp.noMatch : mp.empty}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as p (p.id)}
					{@render row(p)}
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

{#snippet payCell(p: PurchaseSummary)}
	{#if p.status === 'posted'}
		<Badge variant={payBadge[p.pay_status]}>{mp.payStatus[p.pay_status]}</Badge>
		{#if p.payment_type === 'credit' && p.pay_status !== 'paid' && p.due_date}
			<span
				class={cn(
					'ml-1 text-xs',
					p.due_date < today ? 'text-destructive' : 'text-muted-foreground'
				)}
			>
				{mp.dueOn(formatDate(p.due_date, locale.current))}
			</span>
		{/if}
	{:else}
		<span class="text-muted-foreground">{mp.paymentTypes[p.payment_type]}</span>
	{/if}
{/snippet}

{#snippet row(p: PurchaseSummary)}
	<Table.Row class="relative">
		<Table.Cell class="whitespace-normal">
			<a
				href="/purchases/{p.id}"
				class="font-mono font-medium after:absolute after:inset-0 hover:underline"
			>
				{p.number ?? m.stockDocs.draftNumber}
			</a>
			<span class="ml-2">
				<Badge variant={purchaseBadge[p.status]}>{mp.status[p.status]}</Badge>
			</span>
			{#if p.supplier_invoice_no}
				<p class="mt-0.5 font-mono text-xs text-muted-foreground">{p.supplier_invoice_no}</p>
			{/if}
			<p class="mt-0.5 text-xs text-muted-foreground md:hidden">
				{[p.supplier, formatDate(p.business_date, locale.current)].filter(Boolean).join(' · ')}
			</p>
			<BranchName name={p.branch} class="mt-0.5 xl:hidden" />
			<p class="mt-1 lg:hidden">{@render payCell(p)}</p>
		</Table.Cell>
		<Table.Cell class="hidden whitespace-nowrap sm:table-cell">
			{formatDate(p.business_date, locale.current)}
		</Table.Cell>
		<Table.Cell class="hidden whitespace-normal md:table-cell">
			{p.supplier || '-'}
			<p class="text-xs text-muted-foreground">{p.warehouse} · {mp.linesN(p.lines)}</p>
		</Table.Cell>
		<Table.Cell class="hidden whitespace-normal xl:table-cell">{p.branch}</Table.Cell>
		<Table.Cell class="text-right whitespace-nowrap tabular-nums">
			<span class="font-medium">{formatRupiah(p.total_amount)}</span>
			{#if p.status === 'posted' && p.pay_status === 'partial'}
				<p class="text-xs text-muted-foreground">{mp.paid} {formatRupiah(p.paid_amount)}</p>
			{/if}
		</Table.Cell>
		<Table.Cell class="hidden lg:table-cell">{@render payCell(p)}</Table.Cell>
	</Table.Row>
{/snippet}
