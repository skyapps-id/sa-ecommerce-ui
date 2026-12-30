<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '#lib/components/ui/table/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { api } from '#lib/api.js';
	import { formatLedger, accountName, sides } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { isZero, validPeriod } from '#lib/reports.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	const ma = $derived(t().accounting);
	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['ledger', 'trial-balance', range],
		queryFn: () => api.admin.ledger.trialBalance(range),
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const data = $derived(q.data);

	/** Opening, movement and closing, each as debit and credit. */
	const WHERE = [
		'hidden xl:table-cell',
		'hidden border-r xl:table-cell',
		'hidden md:table-cell',
		'hidden border-r md:table-cell',
		'hidden sm:table-cell',
		'hidden pr-5 sm:table-cell'
	];
	const rows = $derived.by(() => {
		if (!data) return [];
		const list = data.rows.map((r) => ({
			id: r.account_id,
			code: r.code,
			name: accountName(r, locale.current),
			cells: six(r.opening, r.debit, r.credit, r.closing)
		}));
		if (!isZero(data.retained)) {
			list.push({
				id: '',
				code: '',
				name: ma.trial.retained,
				cells: six(data.retained, '0', '0', data.retained)
			});
		}
		return list;
	});
	function six(opening: string, debit: string, credit: string, closing: string): string[] {
		const [a, b] = [sides(opening), sides(closing)];
		return [a.debit, a.credit, debit, credit, b.debit, b.credit];
	}
	const totals = $derived(
		data && [
			data.opening_debit,
			data.opening_credit,
			data.debit,
			data.credit,
			data.closing_debit,
			data.closing_credit
		]
	);
</script>

<PageHeader title={ma.trial.title} description={ma.trial.description} />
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
			<Table.Row class="border-b-0 max-sm:hidden">
				<Table.Cell></Table.Cell>
				<Table.Head colspan={2} scope="colgroup" class="hidden border-r text-center xl:table-cell">
					{ma.opening}
				</Table.Head>
				<Table.Head colspan={2} scope="colgroup" class="hidden border-r text-center md:table-cell">
					{ma.movement}
				</Table.Head>
				<Table.Head colspan={2} scope="colgroup" class="pr-5 text-center">{ma.closing}</Table.Head>
			</Table.Row>
			<Table.Row>
				<Table.Head class="pl-5">{ma.account}</Table.Head>
				<Table.Head class="pr-5 text-right sm:hidden">{ma.closing}</Table.Head>
				{#each WHERE as where, i (i)}
					<Table.Head class={cn('text-right', where)}>{i % 2 ? ma.credit : ma.debit}</Table.Head>
				{/each}
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if !rows.length}
				<TableState cols={8} pending={q.isPending} error={q.error} empty={ma.noMovement} />
			{:else}
				{#each rows as r (r.id)}
					<Table.Row>
						<Table.Cell class="pl-5 whitespace-normal">
							{#if r.id}
								<a href="/general-ledger?account={r.id}" class="hover:underline">
									<span class="mr-2 font-mono text-xs text-muted-foreground max-sm:block">
										{r.code}
									</span>{r.name}
								</a>
							{:else}
								{r.name}
							{/if}
						</Table.Cell>
						<!-- Phones: the closing balance and its side. -->
						<Table.Cell class="pr-5 text-right tabular-nums sm:hidden">
							{formatLedger(r.cells[4] || r.cells[5] || '0')}
							{#if r.cells[4] || r.cells[5]}
								<p class="text-xs text-muted-foreground">{r.cells[4] ? ma.debit : ma.credit}</p>
							{/if}
						</Table.Cell>
						{#each r.cells as v, i (i)}
							<Table.Cell class={cn('text-right tabular-nums', WHERE[i])}>
								{v && !isZero(v) ? formatLedger(v) : ''}
							</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
				<Table.Row class="bg-muted/60 font-semibold hover:bg-muted/60">
					<Table.Cell class="pl-5">{ma.total}</Table.Cell>
					<Table.Cell class="pr-5 text-right tabular-nums sm:hidden">
						{#each (totals ?? []).slice(4) as v, i (i)}
							<p>
								<span class="mr-1 text-xs font-normal text-muted-foreground">
									{i ? ma.credit : ma.debit}
								</span>{formatLedger(v)}
							</p>
						{/each}
					</Table.Cell>
					{#each totals ?? [] as v, i (i)}
						<Table.Cell class={cn('text-right tabular-nums', WHERE[i])}>
							{formatLedger(v)}
						</Table.Cell>
					{/each}
				</Table.Row>
			{/if}
		</Table.Body>
	</Table.Root>
</div>
