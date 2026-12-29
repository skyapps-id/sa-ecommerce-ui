<script lang="ts">
	import { page } from '$app/state';
	import { createInfiniteQuery, createQuery } from '@tanstack/svelte-query';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { formatDate } from '#lib/stock.js';
	import { docHref } from '#lib/stockdocs.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mc = $derived(m.cash);
	const id = $derived(page.params.id ?? '');
	const PAGE = 50;
	const COLS = 5;

	let from = $state('');
	let to = $state('');

	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts'],
		queryFn: () => api.admin.cash.list()
	}));
	const account = $derived(accountsQ.data?.find((a) => a.id === id));

	const entriesQ = createInfiniteQuery(() => ({
		queryKey: ['cash', 'entries', id, { from, to }],
		queryFn: ({ pageParam }) =>
			api.admin.cash.entries(id, {
				from: from || undefined,
				to: to || undefined,
				page: pageParam,
				limit: PAGE
			}),
		initialPageParam: 1,
		getNextPageParam: (last, _all, p) => (last.pagination.has_more ? p + 1 : undefined),
		enabled: !!id
	}));
	const rows = $derived(entriesQ.data?.pages.flatMap((p) => p.list) ?? []);
</script>

<PageHeader
	title={account ? mc.bookOf(account.name) : mc.book}
	description={account ? `${mc.balance}: ${formatRupiah(account.balance)}` : undefined}
	back={{ href: '/cash-accounts', label: mc.back }}
/>

<div class="flex flex-wrap items-end gap-3">
	<div class="space-y-1.5">
		<Label for="cb-from">{mc.from}</Label>
		<Input id="cb-from" type="date" bind:value={from} max={to || undefined} class="w-44" />
	</div>
	<div class="space-y-1.5">
		<Label for="cb-to">{mc.to}</Label>
		<Input id="cb-to" type="date" bind:value={to} min={from || undefined} class="w-44" />
	</div>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="hidden sm:table-cell">{mc.date}</Table.Head>
				<Table.Head>{mc.entry}</Table.Head>
				<Table.Head class="text-right sm:hidden">{m.finance.amount}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mc.in}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mc.out}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mc.balanceAfter}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if entriesQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if entriesQ.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-destructive">
						{errorMessage(entriesQ.error)}
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{mc.noEntries}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as e (e.id)}
					<Table.Row>
						<Table.Cell class="hidden align-top whitespace-nowrap sm:table-cell">
							{formatDate(e.business_date, locale.current)}
							<p class="text-xs text-muted-foreground">
								{formatDateTime(e.occurred_at, locale.current)}
							</p>
						</Table.Cell>
						<Table.Cell class="align-top whitespace-normal">
							<span class="font-medium">{mc.entryTypes[e.entry_type] ?? e.entry_type}</span>
							{#if e.reference_number}
								{@render ref(e.reference_type, e.reference_id, e.reference_number)}
							{/if}
							{#if e.notes}<p class="text-xs text-muted-foreground">{e.notes}</p>{/if}
							<p class="text-xs text-muted-foreground sm:hidden">
								{formatDate(e.business_date, locale.current)} · {mc.balanceAfter}
								{formatRupiah(e.balance_after)}
							</p>
						</Table.Cell>
						<Table.Cell
							class="text-right align-top whitespace-nowrap tabular-nums sm:hidden {Number(
								e.amount
							) > 0
								? 'text-success-text'
								: ''}"
						>
							{formatRupiah(e.amount)}
						</Table.Cell>
						<Table.Cell
							class="hidden text-right align-top whitespace-nowrap text-success-text tabular-nums sm:table-cell"
						>
							{Number(e.amount) > 0 ? formatRupiah(e.amount) : ''}
						</Table.Cell>
						<Table.Cell
							class="hidden text-right align-top whitespace-nowrap tabular-nums sm:table-cell"
						>
							{Number(e.amount) < 0 ? formatRupiah(e.amount.slice(1)) : ''}
						</Table.Cell>
						<Table.Cell
							class="hidden text-right align-top whitespace-nowrap text-muted-foreground tabular-nums sm:table-cell"
						>
							{formatRupiah(e.balance_after)}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

{#if entriesQ.hasNextPage}
	<div class="flex justify-center">
		<Button
			variant="outline"
			disabled={entriesQ.isFetchingNextPage}
			onclick={() => entriesQ.fetchNextPage()}
		>
			{mc.more}
		</Button>
	</div>
{/if}

{#snippet ref(type: string, refId: string | null, number: string)}
	<p class="text-xs text-muted-foreground">
		{mc.refs[type] ?? type}
		{#if refId && docHref(type, refId, number)}
			<a href={docHref(type, refId, number)} class="font-mono hover:underline">{number}</a>
		{:else}
			<span class="font-mono">{number}</span>
		{/if}
	</p>
{/snippet}
