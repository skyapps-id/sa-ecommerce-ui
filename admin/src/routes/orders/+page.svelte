<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import BanknoteIcon from '@lucide/svelte/icons/banknote';
	import BanIcon from '@lucide/svelte/icons/ban';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import StoreIcon from '@lucide/svelte/icons/store';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import XIcon from '@lucide/svelte/icons/x';
	import type { AdminOrder, OrderStatus } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import {
		isOrderStatus,
		itemCount,
		itemsSummary,
		STATUS_FILTERS,
		statusVariant
	} from '#lib/orders.js';
	import { page as appPage } from '$app/state';
	import { replaceState } from '$app/navigation';

	const m = $derived(t());
	const mo = $derived(m.orders);

	const LIMIT = 20;
	const url = appPage.url.searchParams;

	// The filter and the page live in the URL so a reload or the back button keeps them.
	let status = $state<OrderStatus[]>((url.get('status') ?? '').split(',').filter(isOrderStatus));
	let refundOnly = $state(url.get('needs_refund') === 'true');
	let cancelOnly = $state(url.get('cancel_requested') === 'true');
	let transferOnly = $state(url.get('transfer_review') === 'true');
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	let from = $state(url.get('from') ?? '');
	let to = $state(url.get('to') ?? '');
	const branch = new Filter(url.get('branch'));
	let page = $state(Math.max(1, Math.floor(Number(url.get('page'))) || 1));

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
		if (refundOnly) q.set('needs_refund', 'true');
		if (cancelOnly) q.set('cancel_requested', 'true');
		if (transferOnly) q.set('transfer_review', 'true');
		if (search) q.set('q', search);
		if (from) q.set('from', from);
		if (to) q.set('to', to);
		if (branch.id) q.set('branch', branch.id);
		if (page > 1) q.set('page', String(page));
		const next = q.size ? `?${q}` : appPage.url.pathname;
		try {
			replaceState(next, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const branches = useBranches();
	const listQ = createQuery(() => ({
		queryKey: [
			'orders',
			'list',
			{ status, refundOnly, cancelOnly, transferOnly, search, from, to, branch: branch.id, page }
		],
		queryFn: () =>
			branch.api.admin.orders.list({
				status,
				needs_refund: refundOnly,
				cancel_requested: cancelOnly,
				transfer_review: transferOnly,
				q: search,
				from: from || undefined,
				to: to || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const counts = $derived(listQ.data?.counts);
	const refundCount = $derived(listQ.data?.needs_refund ?? 0);
	const cancelCount = $derived(listQ.data?.cancel_requests ?? 0);
	const transferCount = $derived(listQ.data?.transfer_reviews ?? 0);
	const showTransfer = $derived(transferCount > 0 || transferOnly);
	const showRefund = $derived(refundCount > 0 || refundOnly);
	const showCancel = $derived(cancelCount > 0 || cancelOnly);
	const hasButtons = $derived(showRefund || showCancel || showTransfer);
	const filtered = $derived(
		!!(
			status.length ||
			refundOnly ||
			cancelOnly ||
			transferOnly ||
			search ||
			from ||
			to ||
			branch.id
		)
	);

	const statusText = (o: Pick<AdminOrder, 'status' | 'is_pickup'>) =>
		(o.is_pickup && mo.pickupStatus[o.status as keyof typeof mo.pickupStatus]) ||
		mo.status[o.status];
</script>

<PageHeader title={mo.title} description={mo.description} />

<!-- The two buttons sit beside the search, and end the single row once the screen fits it all. -->
<div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:flex xl:flex-wrap">
	<div
		class="relative col-span-full xl:-order-2 {hasButtons
			? 'xl:w-80 2xl:w-auto 2xl:max-w-sm 2xl:flex-1'
			: 'xl:max-w-sm xl:flex-1'}"
	>
		<label for="order-search" class="sr-only">{mo.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="order-search"
			type="search"
			bind:value={searchInput}
			placeholder={mo.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full xl:w-40" />
	<MultiSelect
		bind:value={status}
		options={STATUS_FILTERS.map((value) => ({
			value,
			label: mo.status[value],
			count: counts?.[value]
		}))}
		label={mo.statusFilter}
		allLabel={m.stockDocs.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 xl:w-40"
	/>
	<DateRangeFilter
		bind:from
		bind:to
		label={m.finance.tx.period}
		onchange={() => (page = 1)}
		class="w-full max-md:col-span-full xl:w-52"
	/>
	{#if hasButtons}
		<div
			class="col-span-full flex flex-wrap gap-3 xl:-order-1 xl:flex-1 xl:basis-[calc(100%-21rem)] xl:justify-end 2xl:order-none 2xl:ml-auto 2xl:flex-none 2xl:basis-auto"
		>
			{#if showTransfer}
				<Button
					variant={transferOnly ? 'secondary' : 'outline'}
					aria-pressed={transferOnly}
					class="max-md:flex-1 max-sm:px-2"
					onclick={() => {
						transferOnly = !transferOnly;
						page = 1;
					}}
				>
					<BanknoteIcon aria-hidden="true" />
					{mo.transfer.toCheck}
					<span class="rounded-full bg-muted px-1.5 text-xs tabular-nums">
						{transferCount >= 100 ? '99+' : transferCount}
					</span>
				</Button>
			{/if}
			{#if showCancel}
				<Button
					variant={cancelOnly ? 'secondary' : 'outline'}
					aria-pressed={cancelOnly}
					class="max-md:flex-1 max-sm:px-2"
					onclick={() => {
						cancelOnly = !cancelOnly;
						page = 1;
					}}
				>
					<BanIcon aria-hidden="true" />
					{mo.cancelRequested}
					<span class="rounded-full bg-muted px-1.5 text-xs tabular-nums">
						{cancelCount >= 100 ? '99+' : cancelCount}
					</span>
				</Button>
			{/if}
			{#if showRefund}
				<Button
					variant={refundOnly ? 'secondary' : 'outline'}
					aria-pressed={refundOnly}
					class="text-destructive hover:text-destructive max-md:flex-1 max-sm:px-2"
					onclick={() => {
						refundOnly = !refundOnly;
						page = 1;
					}}
				>
					<TriangleAlertIcon aria-hidden="true" />
					{mo.needsRefund}
					<span class="rounded-full bg-destructive/10 px-1.5 text-xs tabular-nums">
						{refundCount}
					</span>
				</Button>
			{/if}
		</div>
	{/if}
</div>

<!-- Phones get cards: a six-column table does not fit. -->
<ul class="space-y-2 md:hidden" aria-label={mo.title}>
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
			{filtered ? mo.noMatch : mo.none}
		</li>
	{:else}
		{#each rows as o (o.order_no)}
			<li>
				<a
					href="/orders/{o.order_no}"
					class="block rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<p class="font-mono text-sm font-medium">{o.order_no}</p>
							<p class="text-xs text-muted-foreground">
								{formatDateTime(o.created_at, locale.current)}
							</p>
						</div>
						<div class="flex flex-col items-end gap-1">
							<Badge variant={statusVariant(o.status)}>{statusText(o)}</Badge>
							{#if o.transfer_review}
								<Badge variant="warning">{mo.transfer.toCheck}</Badge>
							{/if}
							{#if o.cancel_request?.status === 'pending'}
								<Badge variant="warning">{mo.cancelRequested}</Badge>
							{/if}
							{#if o.needs_refund}
								<Badge variant="destructive">{mo.needsRefund}</Badge>
							{/if}
						</div>
					</div>
					<p class="mt-2 truncate text-sm">{itemsSummary(o, mo.more)}</p>
					{#if o.branch}<BranchName name={o.branch.name} class="mt-1" />{/if}
					<div class="mt-1 flex items-end justify-between gap-3 text-sm">
						<p class="min-w-0 truncate text-muted-foreground">
							{o.contact_name} · {o.is_pickup ? mo.pickup : o.courier_name}
						</p>
						<p class="font-semibold whitespace-nowrap tabular-nums">{formatRupiah(o.total)}</p>
					</div>
				</a>
			</li>
		{/each}
	{/if}
</ul>

<div class="hidden overflow-x-auto rounded-xl border bg-card shadow-xs md:block">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mo.orderNo}</Table.Head>
				<Table.Head>{mo.buyer}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mo.items}</Table.Head>
				<Table.Head class="text-right">{mo.total}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{mo.delivery}</Table.Head>
				<Table.Head>{m.common.status}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={6}>
							<Skeleton class="h-10 w-full" />
						</Table.Cell>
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
						{filtered ? mo.noMatch : mo.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as o (o.order_no)}
					<Table.Row class="relative">
						<Table.Cell>
							<!-- The link covers the row so the whole row opens the order. -->
							<a
								href="/orders/{o.order_no}"
								class="font-mono text-sm font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{o.order_no}
							</a>
							<p class="text-xs text-muted-foreground">
								{formatDateTime(o.created_at, locale.current)}
							</p>
						</Table.Cell>
						<Table.Cell>
							<p class="max-w-44 truncate font-medium">{o.contact_name}</p>
							<p class="max-w-44 truncate text-xs text-muted-foreground">
								{o.customer_id ? o.email : `${mo.guest} · ${o.email}`}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden md:table-cell">
							<p class="max-w-40 truncate">{itemsSummary(o, mo.more)}</p>
							<p class="text-xs text-muted-foreground">
								{mo.itemCount(itemCount(o))}
							</p>
							{#if o.branch}<BranchName name={o.branch.name} />{/if}
						</Table.Cell>
						<Table.Cell class="text-right font-medium whitespace-nowrap tabular-nums">
							{formatRupiah(o.total)}
						</Table.Cell>
						<Table.Cell class="hidden xl:table-cell">
							{#if o.is_pickup}
								<span class="inline-flex items-center gap-1.5">
									<StoreIcon class="size-3.5 text-muted-foreground" aria-hidden="true" />
									{mo.pickup}
								</span>
							{:else}
								<p class="max-w-44 truncate">{o.courier_name} · {o.service_name}</p>
								{#if o.shipment?.tracking_no}
									<p class="font-mono text-xs text-muted-foreground">{o.shipment.tracking_no}</p>
								{/if}
							{/if}
						</Table.Cell>
						<Table.Cell>
							<div class="flex flex-col items-start gap-1">
								<Badge variant={statusVariant(o.status)}>{statusText(o)}</Badge>
								{#if o.transfer_review}
									<Badge variant="warning">{mo.transfer.toCheck}</Badge>
								{/if}
								{#if o.cancel_request?.status === 'pending'}
									<Badge variant="warning">{mo.cancelRequested}</Badge>
								{/if}
								{#if o.needs_refund}
									<Badge variant="destructive">{mo.needsRefund}</Badge>
								{/if}
							</div>
						</Table.Cell>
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
