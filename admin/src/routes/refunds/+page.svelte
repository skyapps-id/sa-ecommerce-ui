<script lang="ts">
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { AdminOrder, RefundRow, RefundStatus } from '@sa-ecommerce/api';
	import { replaceState } from '$app/navigation';
	import { page as appPage } from '$app/state';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import RefundDialog from '#lib/components/orders/RefundDialog.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { isRefundStatus, REFUND_STATUSES, refundVariant } from '#lib/orders.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mr = $derived(m.refunds);
	const queryClient = useQueryClient();

	const LIMIT = 20;
	const url = appPage.url.searchParams;

	// The filter lives in the URL so a reload or the back button keeps it.
	let status = $state<RefundStatus[]>((url.get('status') ?? '').split(',').filter(isRefundStatus));
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	const branch = new Filter(url.get('branch'));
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

	$effect(() => {
		const q = new URLSearchParams();
		if (status.length) q.set('status', status.join(','));
		if (search) q.set('q', search);
		if (branch.param) q.set('branch', branch.param);
		const next = q.size ? `?${q}` : appPage.url.pathname;
		try {
			replaceState(next, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const listQ = createQuery(() => ({
		queryKey: ['refunds', { status, search, branch: branch.id, page }],
		queryFn: () => branch.api.admin.orders.refunds({ status, q: search, page, limit: LIMIT }),
		placeholderData: keepPreviousData,
		refetchInterval: branch.refetchInterval
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const filtered = $derived(!!(status.length || search || branch.param));

	// Marking one sent needs the order: what it received, and how it can go back.
	let paying = $state<AdminOrder | null>(null);
	let payOpen = $state(false);
	let loading = $state('');
	async function pay(no: string) {
		loading = no;
		try {
			paying = await api.admin.orders.get(no);
			payOpen = true;
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			loading = '';
		}
	}
	function paid() {
		void queryClient.invalidateQueries({ queryKey: ['refunds'] });
		void queryClient.invalidateQueries({ queryKey: ['orders'] });
	}
</script>

<PageHeader title={mr.title} description={mr.description} />

<div class="grid grid-cols-2 gap-3 sm:flex">
	<div class="relative max-sm:col-span-full sm:flex-1">
		<label for="refund-search" class="sr-only">{mr.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="refund-search"
			type="search"
			bind:value={searchInput}
			placeholder={mr.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full sm:w-44" />
	<MultiSelect
		bind:value={status}
		options={REFUND_STATUSES.map((value) => ({ value, label: mr.status[value] }))}
		label={mr.statusFilter}
		allLabel={m.stockDocs.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 sm:w-44 lg:w-56"
	/>
</div>

{#snippet account(r: RefundRow)}
	{#if r.via === 'gateway'}
		<p>{mr.viaGateway}</p>
	{:else if r.account_number}
		<p class="font-medium">
			{r.bank_name} <span class="font-mono font-normal">{r.account_number}</span>
		</p>
		<p class="text-xs text-muted-foreground">{r.account_holder}</p>
		{#if r.reject_reason}
			<p class="text-xs wrap-break-word text-destructive">{mr.rejected}: {r.reject_reason}</p>
		{/if}
	{:else}
		<p class="text-muted-foreground">{r.status === 'done' ? '–' : mr.noAccount}</p>
	{/if}
{/snippet}

{#snippet state(r: RefundRow)}
	<Badge variant={refundVariant(r.status)}>{mr.status[r.status]}</Badge>
	{#if r.cash_account}
		<p class="text-xs text-muted-foreground">{mr.sentFrom(r.cash_account)}</p>
	{/if}
{/snippet}

{#snippet action(r: RefundRow)}
	{#if r.status === 'ready' && may('order.refund')}
		<Button size="sm" disabled={loading === r.order_no} onclick={() => pay(r.order_no)}>
			{mr.send}
		</Button>
	{/if}
{/snippet}

<!-- Phones get cards: the table does not fit. -->
<ul class="space-y-2 md:hidden" aria-label={mr.title}>
	{#if listQ.isPending}
		{#each { length: 4 }, i (i)}
			<li><Skeleton class="h-28 w-full rounded-xl" /></li>
		{/each}
	{:else if listQ.isError}
		<li class="rounded-xl border bg-card py-8 text-center">
			<p class="text-destructive">{errorMessage(listQ.error)}</p>
			<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
				{m.common.retry}
			</Button>
		</li>
	{:else if rows.length === 0}
		<li class="rounded-xl border bg-card py-8 text-center text-muted-foreground">
			{filtered ? mr.noMatch : mr.none}
		</li>
	{:else}
		{#each rows as r, i (r.order_no + r.at + i)}
			<li class="space-y-3 rounded-xl border bg-card p-4 text-sm shadow-xs">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<a href="/orders/{r.order_no}" class="font-mono font-medium hover:underline">
							{r.order_no}
						</a>
						<p class="truncate">{r.contact_name}</p>
						<p class="text-xs text-muted-foreground">{formatDateTime(r.at, locale.current)}</p>
						<BranchName name={r.branch} />
					</div>
					<div class="flex flex-col items-end gap-1 text-right">{@render state(r)}</div>
				</div>
				<div>{@render account(r)}</div>
				<div class="flex items-center justify-between gap-3">
					<p class="font-semibold tabular-nums">{formatRupiah(r.amount)}</p>
					{@render action(r)}
				</div>
			</li>
		{/each}
	{/if}
</ul>

<div class="hidden overflow-x-auto rounded-xl border bg-card shadow-xs md:block">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.orders.orderNo}</Table.Head>
				<Table.Head>{mr.buyer}</Table.Head>
				<Table.Head>{mr.account}</Table.Head>
				<Table.Head class="text-right">{mr.amount}</Table.Head>
				<Table.Head>{m.common.status}</Table.Head>
				<Table.Head><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={6}><Skeleton class="h-10 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={6} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							{m.common.retry}
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={6} class="py-10 text-center text-muted-foreground">
						{filtered ? mr.noMatch : mr.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as r, i (r.order_no + r.at + i)}
					<Table.Row>
						<Table.Cell>
							<a href="/orders/{r.order_no}" class="font-mono font-medium hover:underline">
								{r.order_no}
							</a>
							<p class="text-xs text-muted-foreground">{formatDateTime(r.at, locale.current)}</p>
							<BranchName name={r.branch} />
						</Table.Cell>
						<Table.Cell>
							<p class="max-w-44 truncate font-medium">{r.contact_name}</p>
							<p class="max-w-44 truncate text-xs text-muted-foreground" title={r.reason}>
								{r.reason || r.phone}
							</p>
						</Table.Cell>
						<Table.Cell class="whitespace-normal">{@render account(r)}</Table.Cell>
						<Table.Cell class="text-right font-medium whitespace-nowrap tabular-nums">
							{formatRupiah(r.amount)}
						</Table.Cell>
						<Table.Cell>{@render state(r)}</Table.Cell>
						<Table.Cell class="text-right">{@render action(r)}</Table.Cell>
					</Table.Row>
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

{#if paying}
	<RefundDialog bind:open={payOpen} order={paying} onDone={paid} />
{/if}
