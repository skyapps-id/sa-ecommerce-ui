<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import StoreIcon from '@lucide/svelte/icons/store';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import XIcon from '@lucide/svelte/icons/x';
	import type { AdminOrder, OrderStatus } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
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

	// The filter lives in the URL so a reload or the back button keeps it.
	let status = $state<OrderStatus | ''>(
		isOrderStatus(url.get('status')) ? (url.get('status') as OrderStatus) : ''
	);
	let refundOnly = $state(url.get('needs_refund') === 'true');
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	let from = $state(url.get('from') ?? '');
	let to = $state(url.get('to') ?? '');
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
		if (status) q.set('status', status);
		if (refundOnly) q.set('needs_refund', 'true');
		if (search) q.set('q', search);
		if (from) q.set('from', from);
		if (to) q.set('to', to);
		const next = q.size ? `?${q}` : appPage.url.pathname;
		try {
			replaceState(next, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const listQ = createQuery(() => ({
		queryKey: ['orders', 'list', { status, refundOnly, search, from, to, page }],
		queryFn: () =>
			api.admin.orders.list({
				status: status || undefined,
				needs_refund: refundOnly,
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
	const filtered = $derived(!!(status || refundOnly || search || from || to));

	function pick(s: OrderStatus | '') {
		status = s;
		refundOnly = false;
		page = 1;
	}

	const statusText = (o: Pick<AdminOrder, 'status' | 'is_pickup'>) =>
		(o.is_pickup && mo.pickupStatus[o.status as keyof typeof mo.pickupStatus]) ||
		mo.status[o.status];
</script>

<PageHeader title={mo.title} description={mo.description} />

<div class="flex flex-col gap-3">
	<div
		class="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
		role="radiogroup"
		aria-label={mo.statusFilter}
	>
		<Button
			variant={!status && !refundOnly ? 'secondary' : 'ghost'}
			size="sm"
			role="radio"
			aria-checked={!status && !refundOnly}
			onclick={() => pick('')}
		>
			{m.common.all}
		</Button>
		{#each STATUS_FILTERS as s (s)}
			<Button
				variant={status === s && !refundOnly ? 'secondary' : 'ghost'}
				size="sm"
				role="radio"
				aria-checked={status === s && !refundOnly}
				onclick={() => pick(s)}
			>
				{mo.status[s]}
				{#if counts?.[s]}
					<span
						class="rounded-full px-1.5 text-xs tabular-nums {s === 'PAID'
							? 'bg-warning/15 text-warning-text'
							: 'bg-muted text-muted-foreground'}"
					>
						{counts[s]}
					</span>
				{/if}
			</Button>
		{/each}
		{#if refundCount > 0 || refundOnly}
			<Button
				variant={refundOnly ? 'secondary' : 'ghost'}
				size="sm"
				role="radio"
				aria-checked={refundOnly}
				class="text-destructive hover:text-destructive"
				onclick={() => {
					status = '';
					refundOnly = true;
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

	<div class="flex flex-wrap items-end gap-3">
		<div class="relative w-full sm:max-w-sm">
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
		<div class="flex items-end gap-2">
			<div class="space-y-1">
				<Label for="order-from" class="text-xs text-muted-foreground">{mo.from}</Label>
				<Input
					id="order-from"
					type="date"
					bind:value={from}
					max={to || undefined}
					class="w-40"
					onchange={() => (page = 1)}
				/>
			</div>
			<div class="space-y-1">
				<Label for="order-to" class="text-xs text-muted-foreground">{mo.to}</Label>
				<Input
					id="order-to"
					type="date"
					bind:value={to}
					min={from || undefined}
					class="w-40"
					onchange={() => (page = 1)}
				/>
			</div>
			{#if from || to}
				<Button
					variant="ghost"
					size="icon"
					aria-label={mo.clearDates}
					onclick={() => {
						from = '';
						to = '';
						page = 1;
					}}
				>
					<XIcon aria-hidden="true" />
				</Button>
			{/if}
		</div>
	</div>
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
							{#if o.needs_refund}
								<Badge variant="destructive">{mo.needsRefund}</Badge>
							{/if}
						</div>
					</div>
					<p class="mt-2 truncate text-sm">{itemsSummary(o, mo.more)}</p>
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
							<p class="max-w-56 truncate">{itemsSummary(o, mo.more)}</p>
							<p class="text-xs text-muted-foreground">{mo.itemCount(itemCount(o))}</p>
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
