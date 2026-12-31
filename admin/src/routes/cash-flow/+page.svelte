<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import StatementSummary from '#lib/components/ledger/StatementSummary.svelte';
	import StatementRows from '#lib/components/ledger/StatementRows.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import type { SheetTable } from '#lib/export.js';
	import { accountName, cents, formatLedger, fromCents } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { validPeriod } from '#lib/reports.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mc = $derived(ma.cashFlow);
	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['ledger', 'cash-flow', range],
		queryFn: () => api.admin.ledger.cashFlow(range),
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const data = $derived(q.data);
	const sections = $derived(
		data && [
			{ title: mc.operating, help: ma.explain.operating, group: data.operating },
			{ title: mc.investing, help: ma.explain.investing, group: data.investing },
			{ title: mc.financing, help: ma.explain.financing, group: data.financing }
		]
	);
	/** All that came in and all that went out, whatever it was for. */
	const flows = $derived.by(() => {
		let [moneyIn, moneyOut] = [0n, 0n];
		for (const s of sections ?? []) {
			for (const row of s.group.rows) {
				const n = cents(row.amount);
				if (n > 0n) moneyIn += n;
				else moneyOut -= n;
			}
		}
		const most = Number(moneyIn > moneyOut ? moneyIn : moneyOut) || 1;
		return [
			{ label: mc.moneyIn, amount: moneyIn, color: 'bg-chart-4' },
			{ label: mc.moneyOut, amount: moneyOut, color: 'bg-chart-3' }
		].map((f) => ({ ...f, width: (Number(f.amount) / most) * 100 }));
	});
	const table = (): SheetTable => ({
		columns: [
			{ label: ma.code, type: 'text' },
			{ label: ma.account, type: 'text' },
			{ label: m.finance.amount, type: 'number' }
		],
		rows: [
			{ cells: ['', mc.opening, data?.opening ?? ''], bold: true },
			...(sections ?? []).flatMap((s) => [
				{ cells: ['', s.title], bold: true },
				...s.group.rows.map((r) => ({ cells: [r.code, accountName(r, locale.current), r.amount] })),
				{ cells: ['', `${ma.total} ${s.title}`, s.group.total], bold: true }
			]),
			{ cells: ['', mc.net, data?.net ?? ''], bold: true },
			{ cells: ['', mc.closing, data?.closing ?? ''], bold: true }
		]
	});
	const net = $derived(cents(data?.net ?? '0'));
</script>

<PageHeader title={mc.title} description={mc.description} />
<LedgerNotice />
<PeriodFilter>
	<DownloadMenu
		scope=""
		title={mc.title}
		dates={[range.from, range.to]}
		{table}
		disabled={!data || q.isPlaceholderData}
	/>
</PeriodFilter>

{#if data}
	<StatementSummary
		label={net > 0n ? mc.grew : net < 0n ? mc.shrank : mc.same}
		value={formatLedger(fromCents(net < 0n ? -net : net))}
		tone={net < 0n ? 'text-destructive' : ''}
	>
		<ul class="space-y-3.5 text-sm">
			{#each flows as f (f.label)}
				<li>
					<div class="flex items-baseline justify-between gap-3">
						<span>{f.label}</span>
						<span class="font-medium tabular-nums">{formatLedger(fromCents(f.amount))}</span>
					</div>
					<div class="mt-1.5 h-2.5 rounded-full bg-muted" aria-hidden="true">
						<div class={cn('h-full rounded-full', f.color)} style:width="{f.width}%"></div>
					</div>
				</li>
			{/each}
		</ul>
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
				<Table.Head class="pr-5 text-right">{m.finance.amount}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if !data || !sections}
				<TableState cols={2} pending={q.isPending} error={q.error} empty={ma.noMovement} />
			{:else}
				<StatementRows rows={[]} total={{ label: mc.opening, cells: [data.opening] }} />
				{#each sections as s (s.title)}
					<StatementRows
						title={s.title}
						help={s.help}
						rows={s.group.rows.map((row) => ({ row, cells: [row.amount] }))}
						empty={mc.none}
						total={s.group.rows.length > 1
							? { label: ma.total, cells: [s.group.total] }
							: undefined}
					/>
				{/each}
				<StatementRows rows={[]} total={{ label: mc.net, cells: [data.net] }} />
				<StatementRows
					rows={[]}
					total={{ label: mc.closing, cells: [data.closing], strong: true }}
				/>
			{/if}
		</Table.Body>
	</Table.Root>
</div>
