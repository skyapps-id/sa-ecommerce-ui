<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '#lib/components/ui/table/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import StatementRows from '#lib/components/ledger/StatementRows.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { api } from '#lib/api.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { validPeriod } from '#lib/reports.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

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
			{ title: mc.operating, group: data.operating },
			{ title: mc.investing, group: data.investing },
			{ title: mc.financing, group: data.financing }
		]
	);
</script>

<PageHeader title={mc.title} description={mc.description} />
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
