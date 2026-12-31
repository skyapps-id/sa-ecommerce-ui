<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import type { StatementGroup } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import SheetBars from '#lib/components/ledger/SheetBars.svelte';
	import StatementRows from '#lib/components/ledger/StatementRows.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import type { SheetTable } from '#lib/export.js';
	import { accountName, cents, fromCents } from '#lib/ledger.js';
	import { isZero } from '#lib/reports.js';
	import { todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const ma = $derived(t().accounting);
	const mb = $derived(ma.sheet);
	let date = $state(todayJakarta());

	const q = createQuery(() => ({
		queryKey: ['ledger', 'balance-sheet', date],
		queryFn: () => api.admin.ledger.balanceSheet(date),
		enabled: !!date,
		placeholderData: keepPreviousData
	}));
	const data = $derived(q.data);
	const rowsOf = (g: StatementGroup) => g.rows.map((row) => ({ row, cells: [row.amount] }));
	const filled = (gs: StatementGroup[]) => gs.filter((g) => g.rows.length);
	const funded = $derived(
		data && fromCents(cents(data.total_liabilities) + cents(data.total_equity))
	);
	// Earnings have no account of their own.
	const equity = $derived(
		data && [
			...rowsOf(data.equity),
			...[
				{ name: mb.retained, amount: data.retained },
				{ name: mb.currentEarnings, amount: data.current_earnings }
			]
				.filter((e) => !isZero(e.amount))
				.map((e) => ({
					row: { account_id: '', code: '', name: e.name, name_en: '' },
					cells: [e.amount]
				}))
		]
	);

	const table = (): SheetTable => {
		type Line = {
			row: Pick<StatementGroup['rows'][number], 'code' | 'name' | 'name_en'>;
			cells: string[];
		};
		const accounts = (list: Line[]) =>
			list.map(({ row, cells }) => ({
				cells: [row.code, accountName(row, locale.current), cells[0]]
			}));
		const total = (label: string, amount = '') => ({ cells: ['', label, amount], bold: true });
		const groups = (list: StatementGroup[] = []) =>
			filled(list).flatMap((g) => [total(ma.types[g.type]), ...accounts(rowsOf(g))]);
		return {
			columns: [
				{ label: ma.code, type: 'text' },
				{ label: ma.account, type: 'text' },
				{ label: t().finance.amount, type: 'number' }
			],
			rows: [
				...groups(data?.assets),
				total(mb.totalAssets, data?.total_assets),
				...groups(data?.liabilities),
				total(mb.totalLiabilities, data?.total_liabilities),
				total(mb.equity),
				...accounts(equity ?? []),
				total(mb.totalEquity, data?.total_equity),
				total(mb.totalFunded, funded)
			]
		};
	};
</script>

<PageHeader title={mb.title} description={mb.description} />
<LedgerNotice />

<div class="flex flex-wrap items-end gap-3">
	<div class="space-y-1.5 max-sm:flex-1 sm:w-48">
		<Label for="bs-date">{mb.asOf}</Label>
		<Input id="bs-date" type="date" bind:value={date} />
	</div>
	{#if date !== todayJakarta()}
		<Button variant="outline" onclick={() => (date = todayJakarta())}>{mb.today}</Button>
	{/if}
	<DownloadMenu
		scope=""
		title={mb.title}
		dates={[date]}
		{table}
		disabled={!data || q.isPlaceholderData}
	/>
</div>

{#if data && !(isZero(data.total_assets) && isZero(data.total_equity))}
	<section class="rounded-xl border bg-card p-5 shadow-xs">
		<SheetBars sheet={data} wide />
		<p class="mt-5 flex flex-wrap items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
			<Badge variant={data.balanced ? 'success' : 'destructive'}>
				{data.balanced ? mb.balanced : mb.unbalanced}
			</Badge>
			{mb.equal}
		</p>
	</section>
{/if}

<div
	class={cn(
		'grid items-stretch gap-6 transition-opacity lg:grid-cols-2',
		q.isPlaceholderData && 'opacity-50'
	)}
	aria-busy={q.isFetching}
>
	<section class="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
		<header class="border-b px-5 py-4">
			<h2 class="font-semibold">{mb.assets}</h2>
			<p class="text-sm text-muted-foreground">{ma.explain.asset}</p>
		</header>
		<Table.Root>
			<Table.Body>
				{#if !data}
					<TableState cols={2} pending={q.isPending} error={q.error} empty="" />
				{:else}
					{#each filled(data.assets) as g (g.type)}
						<StatementRows title={ma.types[g.type]} rows={rowsOf(g)} />
					{:else}
						<StatementRows rows={[]} empty={mb.none} />
					{/each}
				{/if}
			</Table.Body>
		</Table.Root>
		{@render grand(mb.totalAssets, data?.total_assets)}
	</section>

	<section class="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
		<header class="border-b px-5 py-4">
			<h2 class="font-semibold">{mb.fundedBy}</h2>
			<p class="text-sm text-muted-foreground">{ma.explain.funding}</p>
		</header>
		<Table.Root>
			<Table.Body>
				{#if !data}
					<TableState cols={2} pending={q.isPending} error={q.error} empty="" />
				{:else}
					{#each filled(data.liabilities) as g (g.type)}
						<StatementRows title={ma.types[g.type]} rows={rowsOf(g)} />
					{:else}
						<StatementRows title={mb.liabilities} rows={[]} empty={mb.none} />
					{/each}
					<StatementRows
						rows={[]}
						total={{ label: mb.totalLiabilities, cells: [data.total_liabilities] }}
					/>
					<StatementRows
						title={mb.equity}
						help={ma.explain.equity}
						rows={equity ?? []}
						empty={mb.none}
						total={{ label: mb.totalEquity, cells: [data.total_equity] }}
					/>
				{/if}
			</Table.Body>
		</Table.Root>
		{@render grand(mb.totalFunded, funded)}
	</section>
</div>

<!-- At the foot of both cards, so the two totals sit side by side. -->
{#snippet grand(label: string, amount: string | undefined)}
	{#if amount !== undefined}
		<div class="mt-auto">
			<Table.Root>
				<Table.Body>
					<StatementRows rows={[]} total={{ label, cells: [amount], strong: true }} />
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
{/snippet}
