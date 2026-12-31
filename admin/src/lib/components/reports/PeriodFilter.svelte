<script lang="ts">
	import type { Snippet } from 'svelte';
	import { createQuery } from '@tanstack/svelte-query';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { fiscalStart, fiscalYearOf } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { validPeriod } from '#lib/reports.js';
	import { todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	/** More filters of one report, in the same row. */
	let { children }: { children?: Snippet } = $props();

	const m = $derived(t());
	const booksQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const startMonth = $derived(booksQ.data?.fiscal_start_month ?? 1);
	// The fiscal year is only a choice of its own when it is not the calendar year.
	const extra = $derived.by(() => {
		if (startMonth === 1) return [];
		const to = todayJakarta();
		const from = `${fiscalStart(fiscalYearOf(to, startMonth), startMonth)}-01`;
		return [{ label: m.reports.fiscalYear, from, to }];
	});
</script>

<div class="flex flex-wrap items-end gap-3">
	<div class="space-y-1.5 max-sm:w-full sm:w-72">
		<Label for="report-period">{m.reports.period}</Label>
		<DateRangeFilter
			id="report-period"
			bind:from={reportPeriod.from}
			bind:to={reportPeriod.to}
			all={false}
			align="start"
			{extra}
		/>
	</div>
	{@render children?.()}
</div>
{#if !validPeriod(reportPeriod)}
	<p role="alert" class="text-sm text-destructive">{m.reports.badPeriod}</p>
{/if}
