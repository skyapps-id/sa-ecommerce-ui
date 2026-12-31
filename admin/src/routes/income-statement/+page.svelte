<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import type { IncomeStatement, StatementRow } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import BranchProfits from '#lib/components/ledger/BranchProfits.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import SplitBar from '#lib/components/ledger/SplitBar.svelte';
	import StatementSummary from '#lib/components/ledger/StatementSummary.svelte';
	import StatementRows from '#lib/components/ledger/StatementRows.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import type { SheetTable } from '#lib/export.js';
	import { accountName, cents, formatLedger, fromCents, periodBefore } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { isZero, percentOf, validPeriod } from '#lib/reports.js';
	import { formatDate, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mi = $derived(ma.income);
	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const branches = useBranches();
	/** A branch, 'company' for what belongs to none, '' for everything. */
	let of = $state(branch.id);
	const q = createQuery(() => ({
		queryKey: ['ledger', 'income-statement', range, of],
		queryFn: async () => {
			const [now, previous] = await Promise.all([
				api.admin.ledger.incomeStatement({ ...range, of: of || undefined }),
				api.admin.ledger.incomeStatement({ ...periodBefore(range), of: of || undefined })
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
		{
			i: 0,
			title: ma.classes.income,
			help: ma.explain.income,
			total: mi.netSales,
			of: (s: IncomeStatement) => s.net_sales
		},
		{
			i: 1,
			title: ma.classes.cogs,
			help: ma.explain.cogs,
			total: mi.grossProfit,
			of: (s: IncomeStatement) => s.gross_profit
		},
		{
			i: 2,
			title: ma.classes.expense,
			help: ma.explain.expense,
			total: mi.operatingProfit,
			of: (s: IncomeStatement) => s.operating_profit
		}
	]);
	const other = $derived([
		{ title: ma.types.other_income, rows: rows(3) },
		{ title: ma.types.other_expense, rows: rows(4) }
	]);
	const used = $derived([now, previous].some((s) => s?.groups.some((g) => g.rows.length)));
	const lost = $derived(!!now?.net_profit.startsWith('-'));
	const parts = $derived.by(() => {
		if (!now) return [];
		// Everything earned; the parts below add up to it.
		const earned = fromCents(cents(now.net_sales) + cents(now.groups[3].total));
		const part = (label: string, amount: string, color: string) => ({
			label,
			amount,
			color,
			note: lost ? '' : `${percentOf(amount, earned, locale.current) ?? '0'}%`
		});
		const list = [
			part(ma.overview.cogs, now.groups[1].total, 'bg-chart-3'),
			part(ma.overview.expenses, now.groups[2].total, 'bg-chart-2')
		];
		if (!isZero(now.groups[4].total)) {
			list.push(part(ma.types.other_expense, now.groups[4].total, 'bg-chart-5'));
		}
		if (!lost) list.push(part(mi.left, now.net_profit, 'bg-chart-1'));
		return list;
	});
	const table = (): SheetTable => {
		const accounts = (list: ReturnType<typeof rows>) =>
			list.map(({ row, cells: c }) => ({
				cells: [row.code, accountName(row, locale.current), c[0], c[2]]
			}));
		const total = (label: string, c: string[]) => ({
			cells: ['', label, c[0], c[2]],
			bold: true
		});
		return {
			columns: [
				{ label: ma.code, type: 'text' },
				{ label: ma.account, type: 'text' },
				{ label: m.reports.now, type: 'number' },
				{ label: m.reports.previous, type: 'number' }
			],
			rows: [
				...SECTIONS.flatMap((s) => [
					{ cells: ['', s.title], bold: true },
					...accounts(rows(s.i)),
					total(s.total, sum(s.of))
				]),
				...other
					.filter((o) => o.rows.length)
					.flatMap((o) => [{ cells: ['', o.title], bold: true }, ...accounts(o.rows)]),
				total(
					mi.netProfit,
					sum((s) => s.net_profit)
				)
			]
		};
	};
	const EXTRA = 'hidden sm:table-cell';
</script>

<PageHeader title={mi.title} description={mi.description} />
<LedgerNotice followed />
<PeriodFilter>
	{#if branches.known}
		<div class="space-y-1.5 max-sm:w-full sm:w-52">
			<Label for="income-branch">{m.branches.profitOf}</Label>
			<select id="income-branch" bind:value={of} class="{nativeSelect} w-full">
				<option value="">{m.branches.all}</option>
				{#each branches.list as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
				<option value="company">{m.branches.company}</option>
			</select>
		</div>
	{/if}
	<DownloadMenu
		title={mi.fileTitle}
		dates={[range.from, range.to]}
		{table}
		scope={of === 'company'
			? m.branches.company
			: (branches.list.find((b) => b.id === of)?.name ?? '')}
		disabled={!used || q.isPlaceholderData}
	/>
</PeriodFilter>

{#if now && used}
	<StatementSummary
		label={lost ? ma.overview.loss : ma.overview.profit}
		value={formatLedger(lost ? now.net_profit.slice(1) : now.net_profit)}
		tone={lost ? 'text-destructive' : ''}
		note={cents(now.net_sales) > 0n && lost ? mi.per100Loss : undefined}
	>
		{#if cents(now.net_sales) > 0n}
			<p class="mb-2 text-sm font-medium">{lost ? mi.spent : mi.per100}</p>
			<SplitBar {parts} />
		{:else}
			<p class="text-sm text-muted-foreground">{mi.nothingSold}</p>
		{/if}
	</StatementSummary>
{/if}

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
						help={s.help}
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
{#if now && used && !of && now.branches.length}
	<BranchProfits rows={now.branches} total={now} onpick={(id) => (of = id)} />
{/if}
<p class="text-sm text-muted-foreground">{mi.note}</p>
