<script lang="ts">
	import type { Component } from 'svelte';
	import { createQuery } from '@tanstack/svelte-query';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import FileSpreadsheetIcon from '@lucide/svelte/icons/file-spreadsheet';
	import ListTreeIcon from '@lucide/svelte/icons/list-tree';
	import LockIcon from '@lucide/svelte/icons/lock';
	import NotebookPenIcon from '@lucide/svelte/icons/notebook-pen';
	import ScaleIcon from '@lucide/svelte/icons/scale';
	import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import WavesIcon from '@lucide/svelte/icons/waves';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import CashSteps from '#lib/components/ledger/CashSteps.svelte';
	import ClosingChecks from '#lib/components/ledger/ClosingChecks.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import MonthsChart from '#lib/components/ledger/MonthsChart.svelte';
	import OverviewCard from '#lib/components/ledger/OverviewCard.svelte';
	import SheetBars from '#lib/components/ledger/SheetBars.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { periodRange } from '#lib/finance.js';
	import {
		cents,
		closingMonths,
		fiscalName,
		fiscalStart,
		fiscalYearOf,
		formatLedger,
		formatMonth,
		fromCents
	} from '#lib/ledger.js';
	import { isZero } from '#lib/reports.js';
	import { formatDate, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const ma = $derived(t().accounting);
	const mo = $derived(ma.overview);
	const today = todayJakarta();
	const range = periodRange('month', today);
	const month = $derived(formatMonth(today.slice(0, 7), locale.current));

	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const books = $derived(stateQ.data);
	const incomeQ = createQuery(() => ({
		queryKey: ['ledger', 'income-statement', 'month', range],
		queryFn: () => api.admin.ledger.incomeStatement(range)
	}));
	const sheetQ = createQuery(() => ({
		queryKey: ['ledger', 'balance-sheet', today],
		queryFn: () => api.admin.ledger.balanceSheet(today)
	}));
	const cashQ = createQuery(() => ({
		queryKey: ['ledger', 'cash-flow', range],
		queryFn: () => api.admin.ledger.cashFlow(range)
	}));
	const monthsQ = createQuery(() => ({
		queryKey: ['ledger', 'months'],
		queryFn: () => api.admin.ledger.months()
	}));
	const checkQ = createQuery(() => ({
		queryKey: ['ledger', 'close-check'],
		queryFn: () => api.admin.ledger.closeCheck(),
		enabled: !!books?.started_at
	}));

	const income = $derived(incomeQ.data);
	const months = $derived(monthsQ.data ?? []);
	const lastMonth = $derived(months.at(-2));
	const lost = $derived(!!income?.net_profit.startsWith('-'));
	/** From sales down to profit; costs count below zero. */
	const steps = $derived.by(() => {
		if (!income) return [];
		const total = (i: number) => cents(income.groups[i]?.total ?? '0');
		const other = total(3) - total(4);
		return [
			{ label: ma.income.netSales, amount: income.net_sales, color: 'bg-chart-1' },
			{ label: mo.cogs, amount: fromCents(-total(1)), color: 'bg-chart-3' },
			{ label: mo.expenses, amount: fromCents(-total(2)), color: 'bg-chart-3' },
			...(other ? [{ label: mo.other, amount: fromCents(other), color: 'bg-chart-2' }] : [])
		];
	});
	const longest = $derived(Math.max(1, ...steps.map((s) => Math.abs(Number(s.amount)))));

	const nextMonth = $derived(checkQ.data?.month || books?.start_date?.slice(0, 7) || '');
	const next = $derived(nextMonth && formatMonth(nextMonth, locale.current));

	/** The fiscal year of the month in line, month by month. */
	const startMonth = $derived(books?.fiscal_start_month ?? 1);
	const year = $derived(fiscalYearOf(nextMonth || today, startMonth));
	const yearMonths = $derived(
		closingMonths(fiscalStart(year, startMonth), {
			start: books?.start_date ?? '',
			closedThrough: books?.closed_through ?? '',
			today,
			next: checkQ.data?.month ?? '',
			ready: checkQ.data?.ready ?? false
		})
	);

	let view = $state<'chart' | 'table'>('chart');
	const EXPLORE: { key: keyof typeof mo.explore; href: string; icon: Component }[] = [
		{ key: 'ledger', href: '/general-ledger', icon: BookOpenIcon },
		{ key: 'journals', href: '/journals', icon: NotebookPenIcon },
		{ key: 'trial', href: '/trial-balance', icon: ScaleIcon },
		{ key: 'accounts', href: '/accounts', icon: ListTreeIcon }
	];
</script>

<PageHeader title={mo.title} description={mo.description} />
<LedgerNotice />

{#snippet unbooked(title: string, help: string, count: number)}
	<a
		href="/settings/accounting"
		class="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 hover:bg-destructive/10"
	>
		<TriangleAlertIcon class="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
		<span>
			<span class="block font-medium text-destructive">
				{title}: {count}
			</span>
			<span class="text-sm">{help}</span>
		</span>
	</a>
{/snippet}
{#if books?.failures.length}
	{@render unbooked(ma.settings.failuresTitle, ma.settings.failuresHelp, books.failures.length)}
{/if}
{#if books?.missing.length}
	{@render unbooked(ma.settings.missingTitle, ma.settings.missingHelp, books.missing.length)}
{/if}

<div class="grid gap-6 lg:grid-cols-2">
	<OverviewCard
		id="ov-profit"
		icon={TrendingUpIcon}
		title={mo.profitTitle}
		note={month}
		link={{ href: '/income-statement', label: mo.openIncome }}
		pending={incomeQ.isPending}
		error={incomeQ.error}
	>
		{#if income}
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
				<p class="text-3xl font-bold tracking-tight tabular-nums">
					{formatLedger(lost ? income.net_profit.slice(1) : income.net_profit)}
				</p>
				{#if !isZero(income.net_profit)}
					<Badge variant={lost ? 'destructive' : 'success'}>{lost ? mo.loss : mo.profit}</Badge>
				{/if}
			</div>
			{#if lastMonth}
				<p class="mt-1 text-sm text-muted-foreground">
					{mo.lastMonth(formatLedger(lastMonth.profit))}
				</p>
			{/if}
			<ul class="mt-5 space-y-3.5 text-sm">
				{#each steps as s (s.label)}
					<li>
						<div class="flex items-baseline justify-between gap-3">
							<span class="min-w-0">{s.label}</span>
							<span class="shrink-0 font-medium tabular-nums">{formatLedger(s.amount)}</span>
						</div>
						<div class="mt-1.5 h-2 rounded-full bg-muted" aria-hidden="true">
							<div
								class={cn('h-full rounded-full', s.color)}
								style:width="{(Math.abs(Number(s.amount)) / longest) * 100}%"
							></div>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</OverviewCard>

	<OverviewCard
		id="ov-sheet"
		icon={FileSpreadsheetIcon}
		title={mo.sheetTitle}
		note="{mo.today}, {formatDate(today, locale.current)}"
		link={{ href: '/balance-sheet', label: mo.openSheet }}
		pending={sheetQ.isPending}
		error={sheetQ.error}
	>
		{#if sheetQ.data}<SheetBars sheet={sheetQ.data} />{/if}
	</OverviewCard>

	<OverviewCard
		id="ov-cash"
		icon={WavesIcon}
		title={mo.cashTitle}
		note={month}
		link={{ href: '/cash-flow', label: mo.openCash }}
		pending={cashQ.isPending}
		error={cashQ.error}
	>
		{#if cashQ.data}<CashSteps flow={cashQ.data} />{/if}
	</OverviewCard>

	<OverviewCard
		id="ov-closing"
		icon={LockIcon}
		title={mo.closingTitle}
		note={next ? mo.closingNext(next) : ma.periods.description}
		link={{ href: '/period-closing', label: mo.openClosing }}
		pending={stateQ.isPending || checkQ.isLoading}
		error={stateQ.error ?? checkQ.error}
	>
		<ClosingChecks check={checkQ.data} {next} />
		<ol class="mt-6 grid grid-cols-12 gap-1" aria-hidden="true">
			{#each yearMonths as r (r.month)}
				<li
					class="text-center text-[11px] text-muted-foreground"
					title="{formatMonth(r.month, locale.current)}: {ma.periods.statuses[r.status]}"
				>
					<span
						class={cn(
							'mb-1 block h-2.5 rounded-xs',
							r.status === 'closed'
								? 'bg-success'
								: r.month === nextMonth
									? 'bg-primary'
									: 'bg-muted-foreground/20'
						)}
					></span>
					{formatMonth(r.month, locale.current, 'short').slice(0, 3)}
				</li>
			{/each}
		</ol>
		<p class="mt-2 text-sm text-muted-foreground">
			{mo.closedCount(
				yearMonths.filter((r) => r.status === 'closed').length,
				fiscalName(year, startMonth, locale.current)
			)}
			{ma.periods.help}
		</p>
	</OverviewCard>
</div>

<!-- One month alone says no more than the first card. -->
{#if months.length > 1}
	<section class="rounded-xl border bg-card p-5 shadow-xs" aria-labelledby="ov-trend">
		<header class="mb-4 flex flex-wrap items-start justify-between gap-3">
			<div>
				<h2 id="ov-trend" class="font-semibold">{mo.trendTitle}</h2>
				<p class="text-sm text-muted-foreground">{mo.trendHelp}</p>
			</div>
			<div
				role="group"
				aria-labelledby="ov-trend"
				class="inline-flex rounded-lg border bg-muted/50 p-0.5"
			>
				{#each ['chart', 'table'] as const as v (v)}
					<button
						type="button"
						aria-pressed={view === v}
						class={cn(
							'h-8 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
							view === v && 'bg-background text-foreground shadow-sm'
						)}
						onclick={() => (view = v)}
					>
						{mo[v]}
					</button>
				{/each}
			</div>
		</header>
		{#if view === 'chart'}
			<MonthsChart {months} />
		{:else}
			<div class="overflow-x-auto rounded-md border">
				<table class="w-full text-sm">
					<thead class="bg-muted text-xs text-muted-foreground">
						<tr>
							<th class="px-3 py-2 text-left font-medium">{ma.periods.month}</th>
							<th class="px-3 py-2 text-right font-medium max-sm:hidden">{mo.income}</th>
							<th class="px-3 py-2 text-right font-medium max-sm:hidden">{mo.cost}</th>
							<th class="px-3 py-2 text-right font-medium">{mo.result}</th>
						</tr>
					</thead>
					<tbody class="divide-y tabular-nums">
						{#each months.toReversed() as r (r.month)}
							<tr>
								<td class="px-3 py-2">{formatMonth(r.month, locale.current)}</td>
								<td class="px-3 py-2 text-right max-sm:hidden">{formatLedger(r.income)}</td>
								<td class="px-3 py-2 text-right max-sm:hidden">{formatLedger(r.cost)}</td>
								<td
									class={cn(
										'px-3 py-2 text-right font-medium',
										r.profit.startsWith('-') && 'text-destructive'
									)}
								>
									{formatLedger(r.profit)}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>
{/if}

<section aria-labelledby="ov-explore">
	<h2 id="ov-explore" class="mb-3 text-lg font-semibold">{mo.exploreTitle}</h2>
	<ul class="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
		{#each EXPLORE as e (e.key)}
			<li>
				<a
					href={e.href}
					class="flex h-full items-start gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/50 hover:bg-muted/40"
				>
					<span
						class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
					>
						<e.icon class="size-5" aria-hidden="true" />
					</span>
					<span class="min-w-0">
						<span class="block font-semibold">{mo.explore[e.key].title}</span>
						<span class="mt-0.5 block text-sm text-muted-foreground">{mo.explore[e.key].text}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</section>
