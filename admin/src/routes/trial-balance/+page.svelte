<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import type { SheetTable } from '#lib/export.js';
	import { accountName, cents, formatLedger, fromCents, sides } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { isZero, validPeriod } from '#lib/reports.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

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
		'hidden 2xl:table-cell',
		'hidden border-r 2xl:table-cell',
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
	const table = (): SheetTable => ({
		columns: [
			{ label: ma.code, type: 'text' },
			{ label: ma.account, type: 'text' },
			...[ma.opening, ma.movement, ma.closing].flatMap((part) =>
				[ma.debit, ma.credit].map((side) => ({ label: `${part} ${side}`, type: 'number' as const }))
			)
		],
		rows: [
			...rows.map((r) => ({ cells: [r.code, r.name, ...r.cells] })),
			{ cells: ['', ma.total, ...(totals ?? [])], bold: true }
		]
	});
	const gap = $derived(cents(data?.closing_debit ?? '0') - cents(data?.closing_credit ?? '0'));
</script>

<PageHeader title={ma.trial.title} description={ma.trial.description} />
<LedgerNotice />
<PeriodFilter>
	<DownloadMenu
		scope=""
		title={ma.trial.title}
		dates={[range.from, range.to]}
		{table}
		disabled={!rows.length || q.isPlaceholderData}
	/>
</PeriodFilter>

{#if data && rows.length}
	<section
		class={cn(
			'flex items-center gap-4 rounded-xl border p-4',
			gap ? 'border-destructive/30 bg-destructive/5' : 'border-success/30 bg-success/5'
		)}
	>
		{#if gap}
			<TriangleAlertIcon class="size-8 shrink-0 text-destructive" aria-hidden="true" />
		{:else}
			<CircleCheckIcon class="size-8 shrink-0 text-success-text" aria-hidden="true" />
		{/if}
		<div class="min-w-0">
			<p class="font-semibold">{gap ? ma.trial.unbalanced : ma.trial.balanced}</p>
			<p class="text-sm text-muted-foreground">
				{gap
					? ma.trial.unbalancedHelp(formatLedger(fromCents(gap < 0n ? -gap : gap)))
					: ma.trial.balancedHelp(formatLedger(data.closing_debit))}
			</p>
		</div>
	</section>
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
			<Table.Row class="border-b-0 max-sm:hidden">
				<Table.Cell></Table.Cell>
				<Table.Head colspan={2} scope="colgroup" class="hidden border-r text-center 2xl:table-cell">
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
									<span
										class="mr-2 font-mono text-xs whitespace-nowrap text-muted-foreground max-sm:block"
									>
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
