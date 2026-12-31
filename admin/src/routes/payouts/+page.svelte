<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { ClearingOutstanding, ClearingSettlement } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { providerName } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mf = $derived(m.finance);
	const mp = $derived(mf.payouts);
	const COLS = 5;
	const STATUSES: ClearingSettlement['status'][] = ['posted', 'cancelled'];
	let status = $state<ClearingSettlement['status'][]>([]);
	let page = $state(1);

	const outstandingQ = createQuery(() => ({
		queryKey: ['finance', 'outstanding'],
		queryFn: () => api.admin.finance.payouts.outstanding()
	}));
	const listQ = createQuery(() => ({
		queryKey: ['finance', 'payouts', { status, page }],
		queryFn: () => api.admin.finance.payouts.list({ status, page, limit: 20 }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);

	interface Group {
		provider: string;
		channels: ClearingOutstanding[];
		amount: number;
		agedCount: number;
		agedAmount: number;
		oldest: string;
	}
	// One payout covers one provider, so the waiting money is grouped the same way.
	const groups = $derived.by(() => {
		const out: Group[] = [];
		for (const c of outstandingQ.data ?? []) {
			let g = out.find((x) => x.provider === c.provider);
			if (!g) {
				g = {
					provider: c.provider,
					channels: [],
					amount: 0,
					agedCount: 0,
					agedAmount: 0,
					oldest: c.oldest_date
				};
				out.push(g);
			}
			g.channels.push(c);
			g.amount += Number(c.amount);
			g.agedCount += c.aged_count;
			g.agedAmount += Number(c.aged_amount);
			if (c.oldest_date < g.oldest) g.oldest = c.oldest_date;
		}
		return out;
	});
</script>

<PageHeader title={mp.title} description={mp.description} />

<section class="space-y-3" aria-labelledby="po-waiting">
	<h2 id="po-waiting" class="font-semibold">{mp.waiting}</h2>
	{#if outstandingQ.isPending}
		<Skeleton class="h-40 w-full md:max-w-md" />
	{:else if outstandingQ.isError}
		<p class="text-destructive">{errorMessage(outstandingQ.error)}</p>
	{:else if groups.length === 0}
		<p class="rounded-xl border bg-card p-4 text-muted-foreground shadow-xs">{mp.noneWaiting}</p>
	{:else}
		<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
			{#each groups as g (g.provider)}
				<div class="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs">
					<div>
						<div class="flex flex-wrap items-baseline justify-between gap-x-4">
							<h3 class="font-medium">{providerName(g.provider)}</h3>
							<span class="text-xs text-muted-foreground">
								{mp.oldest(formatDate(g.oldest, locale.current))}
							</span>
						</div>
						<p class="mt-1 text-2xl font-bold tracking-tight tabular-nums">
							{formatRupiah(String(g.amount))}
						</p>
					</div>
					<ul class="space-y-1 text-sm">
						{#each g.channels as c (c.channel_id)}
							<li class="flex justify-between gap-4">
								<span class="text-muted-foreground">{c.channel} · {mp.items(c.count)}</span>
								<span class="tabular-nums">{formatRupiah(c.amount)}</span>
							</li>
						{/each}
					</ul>
					{#if g.agedCount > 0}
						<p class="flex gap-2 text-sm text-warning-text">
							<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{mp.aged(g.agedCount, formatRupiah(String(g.agedAmount)))}
						</p>
					{/if}
					{#if may('cash.manage')}
						<Button
							class="mt-auto self-end"
							href="/payouts/new?provider={encodeURIComponent(g.provider)}"
						>
							{mp.record}
						</Button>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</section>

<section class="space-y-3" aria-labelledby="po-history">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 id="po-history" class="font-semibold">{mp.history}</h2>
		<MultiSelect
			bind:value={status}
			options={STATUSES.map((value) => ({ value, label: mp.statuses[value] }))}
			label={m.common.status}
			allLabel={m.stockDocs.allStatuses}
			onchange={() => (page = 1)}
			class="w-full sm:w-44"
		/>
	</div>
	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{mp.number}</Table.Head>
					<Table.Head class="hidden md:table-cell">{mp.into}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{mp.gross}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{mp.fee}</Table.Head>
					<Table.Head class="text-right">{mp.net}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if rows.length === 0}
					<TableState
						cols={COLS}
						pending={listQ.isPending}
						error={listQ.error}
						empty={status.length ? m.stockDocs.noMatch : mp.empty}
					/>
				{/if}
				{#each rows as s (s.id)}
					<Table.Row class={s.status === 'cancelled' ? 'text-muted-foreground' : ''}>
						<Table.Cell class="align-top whitespace-normal">
							<a href="/payouts/{s.id}" class="font-mono font-medium hover:underline">{s.number}</a>
							{#if s.status === 'cancelled'}
								<Badge variant="destructive" class="ml-1">{mp.statuses.cancelled}</Badge>
							{/if}
							<p class="text-xs text-muted-foreground">
								{formatDate(s.received_date, locale.current)} · {providerName(s.provider)} ·
								{mp.items(s.item_count)}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden align-top md:table-cell">{s.cash_account}</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums sm:table-cell">
							{formatRupiah(s.gross)}
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums sm:table-cell">
							{formatRupiah(s.fee)}
						</Table.Cell>
						<Table.Cell class="text-right align-top font-medium tabular-nums">
							{formatRupiah(s.net)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
	<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />
</section>
