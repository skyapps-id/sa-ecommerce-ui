<script lang="ts">
	import type { Snippet } from 'svelte';
	import { createQuery } from '@tanstack/svelte-query';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { api } from '#lib/api.js';
	import { periodRange } from '#lib/finance.js';
	import { fiscalStart, fiscalYearOf } from '#lib/ledger.js';
	import { reportPeriod, type ReportPeriodKind } from '#lib/report-period.svelte.js';
	import { validPeriod } from '#lib/reports.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	/** More filters of one report, in the same row. */
	let { children }: { children?: Snippet } = $props();

	const m = $derived(t());
	const booksQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const startMonth = $derived(booksQ.data?.fiscal_start_month ?? 1);
	// The fiscal year is only a choice of its own when it is not the calendar year.
	const kinds = $derived<ReportPeriodKind[]>([
		'today',
		'week',
		'month',
		'lastMonth',
		'year',
		...(startMonth > 1 || reportPeriod.kind === 'fiscalYear' ? (['fiscalYear'] as const) : []),
		'custom'
	]);

	// Choosing dates starts from the period shown before.
	function pick() {
		const today = todayJakarta();
		if (reportPeriod.kind === 'fiscalYear') {
			reportPeriod.from = `${fiscalStart(fiscalYearOf(today, startMonth), startMonth)}-01`;
			reportPeriod.to = today;
		} else if (reportPeriod.kind !== 'custom') {
			Object.assign(reportPeriod, periodRange(reportPeriod.kind, today));
		}
	}
</script>

<div class="flex flex-wrap items-end gap-3">
	<div class="space-y-1.5 max-sm:w-full sm:w-48">
		<Label for="report-period">{m.reports.period}</Label>
		<select
			id="report-period"
			bind:value={reportPeriod.kind}
			onchange={pick}
			class="{nativeSelect} w-full"
		>
			{#each kinds as k (k)}
				<option value={k}>
					{k === 'fiscalYear' ? m.reports.fiscalYear : m.finance.tx.periods[k]}
				</option>
			{/each}
		</select>
	</div>
	{#if reportPeriod.kind === 'custom'}
		<div class="grid grid-cols-2 gap-3 max-sm:w-full sm:w-80">
			<div class="min-w-0 space-y-1.5">
				<Label for="report-from">{m.cash.from}</Label>
				<Input
					id="report-from"
					type="date"
					bind:value={reportPeriod.from}
					max={reportPeriod.to || undefined}
				/>
			</div>
			<div class="min-w-0 space-y-1.5">
				<Label for="report-to">{m.cash.to}</Label>
				<Input
					id="report-to"
					type="date"
					bind:value={reportPeriod.to}
					min={reportPeriod.from || undefined}
				/>
			</div>
		</div>
	{:else}
		<p class="text-sm text-muted-foreground sm:flex sm:h-9 sm:items-center">
			{formatDate(reportPeriod.from, locale.current)}
			{#if reportPeriod.from !== reportPeriod.to}
				– {formatDate(reportPeriod.to, locale.current)}
			{/if}
		</p>
	{/if}
	{@render children?.()}
</div>
{#if !validPeriod(reportPeriod)}
	<p role="alert" class="text-sm text-destructive">{m.reports.badPeriod}</p>
{/if}
