<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import BanknoteIcon from '@lucide/svelte/icons/banknote';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { Trip, TripStatus } from '@sa-ecommerce/api';
	import { goto, replaceState } from '$app/navigation';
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
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { isTripStatus, TRIP_STATUSES, tripVariant } from '@sa-ecommerce/ui/delivery.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const LIMIT = 20;
	const url = appPage.url.searchParams;

	let status = $state<TripStatus[]>((url.get('status') ?? '').split(',').filter(isTripStatus));
	let driver = $state(url.get('driver') ?? '');
	let cash = $state(url.get('cash') === '1');
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	const branch = new Filter(url.get('branch'));
	let page = $state(1);

	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => {
			if (value === search) return;
			search = value;
			page = 1;
		}, 300);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		const q = new URLSearchParams();
		if (status.length) q.set('status', status.join(','));
		if (driver) q.set('driver', driver);
		if (cash) q.set('cash', '1');
		if (search) q.set('q', search);
		if (branch.id) q.set('branch', branch.id);
		const next = q.size ? `?${q}` : appPage.url.pathname;
		try {
			replaceState(next, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const driversQ = createQuery(() => ({
		queryKey: ['drivers', { branch: branch.id }],
		queryFn: () => branch.api.admin.delivery.drivers.list(),
		enabled: may('delivery.manage')
	}));
	const branches = useBranches();
	const listQ = createQuery(() => ({
		queryKey: ['trips', 'list', { status, driver, cash, search, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.delivery.list({
				status,
				driver_id: driver || undefined,
				cash_held: cash,
				q: search,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData,
		refetchInterval: 30_000
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const empty = $derived(
		status.length || driver || cash || search || branch.id ? md.noMatch : md.none
	);
</script>

<PageHeader title={md.title} description={md.description}>
	{#snippet actions()}
		{#if may('delivery.manage')}
			<Button href="/delivery-trips/new{branch.query}">
				<PlusIcon aria-hidden="true" />{md.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 xl:flex">
	<div class="relative col-span-full xl:flex-1">
		<label for="trip-search" class="sr-only">{md.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="trip-search"
			type="search"
			bind:value={searchInput}
			placeholder={md.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter
		filter={branch}
		onchange={() => {
			driver = '';
			page = 1;
		}}
		class="w-full xl:w-40"
	/>
	<MultiSelect
		bind:value={status}
		options={TRIP_STATUSES.map((value) => ({ value, label: md.status[value] }))}
		label={md.statusFilter}
		allLabel={md.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 xl:w-44"
	/>
	{#if may('delivery.manage')}
		<select
			bind:value={driver}
			onchange={() => (page = 1)}
			aria-label={md.driverFilter}
			class="{nativeSelect} w-full min-w-0 truncate xl:w-44"
		>
			<option value="">{md.allDrivers}</option>
			{#each driversQ.data ?? [] as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
		</select>
	{/if}
	<Button
		variant="outline"
		aria-pressed={cash}
		class={cn(
			!may('delivery.manage') && 'max-xl:col-span-full',
			cash && 'border-primary bg-primary/5 text-primary'
		)}
		onclick={() => {
			cash = !cash;
			page = 1;
		}}
	>
		<BanknoteIcon aria-hidden="true" />{md.cashFilter}
	</Button>
</div>

{#snippet progress(r: Trip)}
	<div class="flex items-center gap-2">
		<div class="flex h-1.5 w-20 overflow-hidden rounded-full bg-muted" aria-hidden="true">
			<span
				class="bg-success"
				style:width="{(r.delivered_count / Math.max(r.stop_count, 1)) * 100}%"
			></span>
			<span
				class="bg-destructive"
				style:width="{(r.failed_count / Math.max(r.stop_count, 1)) * 100}%"
			></span>
		</div>
		<span class="text-sm whitespace-nowrap">{md.delivered(r.delivered_count, r.stop_count)}</span>
	</div>
	{#if r.failed_count}
		<p class="mt-0.5 text-xs text-destructive">{md.failedN(r.failed_count)}</p>
	{/if}
{/snippet}

<ul class="space-y-2 md:hidden" aria-label={md.title}>
	{#if listQ.isPending}
		{#each { length: 3 }, i (i)}<li><Skeleton class="h-28 w-full rounded-xl" /></li>{/each}
	{:else if listQ.isError || rows.length === 0}
		<li class="rounded-xl border bg-card py-8 text-center text-muted-foreground">
			{listQ.isError ? errorMessage(listQ.error) : empty}
		</li>
	{:else}
		{#each rows as r (r.id)}
			<li>
				<a
					href="/delivery-trips/{r.id}"
					class="block space-y-3 rounded-xl border bg-card p-4 text-sm shadow-xs"
				>
					<span class="flex items-start justify-between gap-3">
						<span class="min-w-0">
							<span class="block truncate font-semibold">{r.driver.name}</span>
							<span class="block font-mono text-xs text-muted-foreground">{r.number}</span>
							<span class="block text-xs text-muted-foreground">{r.branch_name}</span>
						</span>
						<Badge variant={tripVariant(r.status)}>{md.status[r.status]}</Badge>
					</span>
					{@render progress(r)}
					{#if Number(r.cash_held) > 0}
						<span class="flex justify-between gap-3">
							<span class="text-muted-foreground">{md.cashHeld}</span>
							<span class="font-semibold tabular-nums">{formatRupiah(r.cash_held)}</span>
						</span>
					{/if}
				</a>
			</li>
		{/each}
	{/if}
</ul>

<div class="hidden overflow-x-auto rounded-xl border bg-card shadow-xs md:block">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{md.trip}</Table.Head>
				<Table.Head>{md.driver}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head>{md.progress}</Table.Head>
				<Table.Head class="text-right">{md.cashHeld}</Table.Head>
				<Table.Head>{m.common.status}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending || listQ.isError || rows.length === 0}
				<TableState cols={6} pending={listQ.isPending} error={listQ.error} {empty} />
			{:else}
				{#each rows as r (r.id)}
					<Table.Row class="cursor-pointer" onclick={() => goto(`/delivery-trips/${r.id}`)}>
						<Table.Cell>
							<a href="/delivery-trips/{r.id}" class="font-mono font-medium hover:underline">
								{r.number}
							</a>
							<p class="text-xs text-muted-foreground">
								{formatDateTime(r.created_at, locale.current)}
							</p>
							<BranchName name={r.branch_name} class="xl:hidden" />
						</Table.Cell>
						<Table.Cell>
							<p class="font-medium">{r.driver.name}</p>
							<p class="text-xs text-muted-foreground">
								{r.driver.plate_no}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal xl:table-cell">{r.branch_name}</Table.Cell>
						<Table.Cell>{@render progress(r)}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">
							{#if Number(r.cash_held) > 0}
								<span class="font-semibold">{formatRupiah(r.cash_held)}</span>
							{:else}<span class="text-muted-foreground">–</span>{/if}
						</Table.Cell>
						<Table.Cell>
							<Badge variant={tripVariant(r.status)}>{md.status[r.status]}</Badge>
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />
