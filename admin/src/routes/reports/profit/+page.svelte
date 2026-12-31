<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { ProfitFigures } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import TableState from '#lib/components/layout/TableState.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import ShareList from '#lib/components/reports/ShareList.svelte';
	import type { SheetTable } from '#lib/export.js';
	import { percentChange } from '#lib/dashboard.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { reportBranch, reportPeriod } from '#lib/report-period.svelte.js';
	import { courierCost, deduct, isZero, percentOf, validPeriod } from '#lib/reports.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mr = $derived(m.reports);
	const mp = $derived(mr.profit);

	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['reports', 'profit', range, reportBranch.id],
		queryFn: () => reportBranch.api.admin.reports.profit(range),
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const now = $derived(q.data?.now);
	const previous = $derived(q.data?.previous);
	const compared = $derived(
		q.data &&
			mr.vsPrevious(
				formatDate(q.data.previous_period.from, locale.current),
				formatDate(q.data.previous_period.to, locale.current)
			)
	);

	interface Row {
		label: string;
		of: (f: ProfitFigures) => string;
		/** A sum of the rows above. */
		sum?: boolean;
		/** Shown even when it is zero in both periods. */
		always?: boolean;
		note?: string;
	}
	const rows = $derived.by((): Row[] => {
		if (!now || !previous) return [];
		const list: Row[] = [
			{ label: mp.goods, of: (f) => f.goods, always: true, note: mp.orders(now.orders) },
			{ label: mp.discount, of: (f) => deduct(f.discount) },
			{ label: mp.outputTax, of: (f) => deduct(f.output_tax) },
			{ label: mp.netSales, of: (f) => f.net_sales, sum: true },
			{ label: mp.cogs, of: (f) => deduct(f.cogs), always: true },
			{ label: mp.returnDifference, of: (f) => f.return_difference },
			{ label: mp.grossProfit, of: (f) => f.gross_profit, sum: true },
			{
				label: mp.shipping,
				of: (f) => f.shipping,
				always: true,
				note: isZero(courierCost(now)) ? undefined : mp.courier(formatRupiah(courierCost(now)))
			},
			{ label: mp.otherIncome, of: (f) => f.other_income },
			{ label: mp.stockDifference, of: (f) => f.stock_difference },
			{ label: mp.cashDifference, of: (f) => f.cash_difference },
			{ label: mp.expenses, of: (f) => deduct(f.expenses), always: true },
			{ label: mp.netProfit, of: (f) => f.net_profit, sum: true }
		];
		return list.filter((r) => r.sum || r.always || !isZero(r.of(now)) || !isZero(r.of(previous)));
	});
	const stats = $derived([
		{ label: mp.netSales, of: (f: ProfitFigures) => f.net_sales, margin: false },
		{ label: mp.grossProfit, of: (f: ProfitFigures) => f.gross_profit, margin: true },
		{ label: mp.netProfit, of: (f: ProfitFigures) => f.net_profit, margin: true }
	]);
	const table = (): SheetTable => ({
		columns: [
			{ label: mp.item, type: 'text' },
			{ label: mr.now, type: 'number' },
			{ label: mr.previous, type: 'number' }
		],
		rows: [
			...rows.map((r) => ({
				cells: [r.label, now ? r.of(now) : '', previous ? r.of(previous) : ''],
				bold: r.sum
			})),
			...(now?.expense_categories.length ? [{ cells: [mp.expensesTitle], bold: true }] : []),
			...(now?.expense_categories.map((e) => ({ cells: [e.name, e.amount] })) ?? [])
		]
	});
	const loss = (v: string) => (Number(v) < 0 ? 'text-destructive' : '');
</script>

{#snippet change(value: number | null)}
	{#if value !== null && value !== 0}
		<span class={value > 0 ? 'text-success-text' : 'text-destructive'}>
			{value > 0 ? '+' : '−'}{Math.abs(value)}%
		</span>
		{compared}
	{/if}
{/snippet}

<PeriodFilter>
	<BranchFilter filter={reportBranch} labelled class="max-sm:w-full sm:w-52" />
	<DownloadMenu
		title={mp.title}
		dates={[range.from, range.to]}
		{table}
		disabled={!now || q.isPlaceholderData}
	/>
</PeriodFilter>

<p class="text-sm text-muted-foreground">
	{mp.official}
	{#if may('ledger.view')}
		<a href="/income-statement" class="font-medium text-primary hover:underline">
			{mp.openOfficial}
		</a>
	{/if}
</p>

{#if now && now.uncosted_orders > 0}
	<p
		class="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning-text"
	>
		<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
		{mp.uncosted(now.uncosted_orders)}
	</p>
{/if}

<div
	class={cn('space-y-6 transition-opacity', q.isPlaceholderData && 'opacity-50')}
	aria-busy={q.isFetching}
>
	<div class="grid gap-3 sm:grid-cols-3">
		{#each stats as s (s.label)}
			<ReportStat
				label={s.label}
				value={q.isError ? '-' : now && formatRupiah(s.of(now))}
				tone={now && loss(s.of(now))}
			>
				{#if now && previous}
					{#if s.margin && percentOf(s.of(now), now.net_sales, locale.current) !== null}
						<p>{mp.margin(percentOf(s.of(now), now.net_sales, locale.current) ?? '')}</p>
					{:else if !s.margin}
						<p>{mp.orders(now.orders)}</p>
					{/if}
					<!-- A percentage from a profit to a loss says nothing. -->
					{#if Number(s.of(now)) >= 0}
						<p>{@render change(percentChange(s.of(now), s.of(previous)))}</p>
					{/if}
				{/if}
			</ReportStat>
		{/each}
	</div>

	<div class="grid items-start gap-6 lg:grid-cols-3">
		<section
			class="overflow-hidden rounded-xl border bg-card shadow-xs lg:col-span-2"
			aria-labelledby="statement"
		>
			<h2 id="statement" class="border-b px-5 py-4 font-semibold">{mp.statement}</h2>
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="pl-5">{mp.item}</Table.Head>
						<Table.Head class="text-right max-sm:pr-5">{mr.now}</Table.Head>
						<Table.Head class="hidden pr-5 text-right sm:table-cell">{mr.previous}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#if !now || !previous}
						<TableState cols={3} pending={q.isPending} error={q.error} empty={mr.noData} />
					{:else}
						{#each rows as r (r.label)}
							<Table.Row class={cn(r.sum && 'bg-muted/50 font-semibold hover:bg-muted/50')}>
								<Table.Cell class="pl-5 whitespace-normal">
									{r.label}
									{#if r.note}
										<p class="text-xs font-normal text-muted-foreground">{r.note}</p>
									{/if}
								</Table.Cell>
								<Table.Cell
									class={cn(
										'text-right align-top tabular-nums max-sm:pr-5',
										r.sum && loss(r.of(now))
									)}
								>
									{formatRupiah(r.of(now))}
								</Table.Cell>
								<Table.Cell
									class="hidden pr-5 text-right align-top text-muted-foreground tabular-nums sm:table-cell"
								>
									{formatRupiah(r.of(previous))}
								</Table.Cell>
							</Table.Row>
						{/each}
					{/if}
				</Table.Body>
			</Table.Root>
		</section>

		<ShareList
			id="expenses"
			title={mp.expensesTitle}
			help={mp.expensesHelp}
			total={now?.expenses ?? '0'}
			rows={q.isError
				? []
				: now?.expense_categories.map((e) => ({
						id: e.category_id,
						label: e.name,
						amount: e.amount
					}))}
		>
			{#snippet empty()}
				<p>{mp.noExpenses}</p>
				<Button variant="outline" size="sm" href="/cash-transactions" class="mt-3">
					{mp.record}
				</Button>
			{/snippet}
		</ShareList>
	</div>
</div>
