<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import type { IncomeStatement, StatementRow } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import StatementRows from '#lib/components/ledger/StatementRows.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { api } from '#lib/api.js';
	import { periodBefore } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { percentOf, validPeriod } from '#lib/reports.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mi = $derived(ma.income);
	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['ledger', 'income-statement', range],
		queryFn: async () => {
			const [now, previous] = await Promise.all([
				api.admin.ledger.incomeStatement(range),
				api.admin.ledger.incomeStatement(periodBefore(range))
			]);
			return { now, previous };
		},
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const now = $derived(q.data?.now);
	const previous = $derived(q.data?.previous);

	/** The amount, its share of net sales, and the period before. */
	function cells(amount: string, before: string): string[] {
		const share = percentOf(amount, now?.net_sales ?? '0', locale.current);
		return [amount, share === null ? '' : `${share}%`, before];
	}
	const sum = (of: (s: IncomeStatement) => string) =>
		now && previous ? cells(of(now), of(previous)) : [];

	/** Accounts of a group in either period, in code order. */
	function rows(i: number): { row: StatementRow; cells: string[] }[] {
		const a = now?.groups[i]?.rows ?? [];
		const b = previous?.groups[i]?.rows ?? [];
		const all = [...a, ...b.filter((x) => !a.some((y) => y.account_id === x.account_id))];
		const amount = (list: StatementRow[], id: string) =>
			list.find((r) => r.account_id === id)?.amount ?? '0';
		return all
			.sort((x, y) => x.code.localeCompare(y.code))
			.map((row) => ({
				row,
				cells: cells(amount(a, row.account_id), amount(b, row.account_id))
			}));
	}
	const SECTIONS = $derived([
		{ i: 0, title: ma.classes.income, total: mi.netSales, of: (s: IncomeStatement) => s.net_sales },
		{
			i: 1,
			title: ma.classes.cogs,
			total: mi.grossProfit,
			of: (s: IncomeStatement) => s.gross_profit
		},
		{
			i: 2,
			title: ma.classes.expense,
			total: mi.operatingProfit,
			of: (s: IncomeStatement) => s.operating_profit
		}
	]);
	const other = $derived([
		{ title: ma.types.other_income, rows: rows(3) },
		{ title: ma.types.other_expense, rows: rows(4) }
	]);
	const used = $derived([now, previous].some((s) => s?.groups.some((g) => g.rows.length)));
	const EXTRA = 'hidden sm:table-cell';
</script>

<PageHeader title={mi.title} description={mi.description} />
<LedgerNotice />
<PeriodFilter />

<div
	class={cn(
		'overflow-hidden rounded-xl border bg-card shadow-xs transition-opacity',
		q.isPlaceholderData && 'opacity-50'
	)}
	aria-busy={q.isFetching}
>
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="pl-5">{ma.account}</Table.Head>
				<Table.Head class="text-right max-sm:pr-5">{m.reports.now}</Table.Head>
				<Table.Head class="{EXTRA} text-right">{mi.ofSales}</Table.Head>
				<Table.Head class="{EXTRA} pr-5 text-right">
					{m.reports.previous}
					{#if previous}
						<span class="block text-xs font-normal">
							{formatDate(previous.period.from, locale.current)} – {formatDate(
								previous.period.to,
								locale.current
							)}
						</span>
					{/if}
				</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if !used}
				<TableState cols={4} pending={q.isPending} error={q.error} empty={ma.noMovement} />
			{:else}
				{#each SECTIONS as s (s.i)}
					<StatementRows
						title={s.title}
						rows={rows(s.i)}
						empty={ma.sheet.none}
						total={{ label: s.total, cells: sum(s.of) }}
						extra={EXTRA}
					/>
				{/each}
				{#each other as o (o.title)}
					{#if o.rows.length}
						<StatementRows title={o.title} rows={o.rows} extra={EXTRA} />
					{/if}
				{/each}
				<StatementRows
					rows={[]}
					total={{ label: mi.netProfit, cells: sum((s) => s.net_profit), strong: true }}
					extra={EXTRA}
				/>
			{/if}
		</Table.Body>
	</Table.Root>
</div>
<p class="text-sm text-muted-foreground">{mi.note}</p>
