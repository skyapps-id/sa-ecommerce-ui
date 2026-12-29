<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { periodRange } from '#lib/finance.js';
	import { reportPeriod, type ReportPeriodKind } from '#lib/report-period.svelte.js';
	import { validPeriod } from '#lib/reports.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	/** More filters of one report, in the same row. */
	let { children }: { children?: Snippet } = $props();

	const KINDS: ReportPeriodKind[] = ['today', 'week', 'month', 'lastMonth', 'year', 'custom'];
	const m = $derived(t());

	// Choosing dates starts from the period shown before.
	function pick() {
		if (reportPeriod.kind !== 'custom') {
			Object.assign(reportPeriod, periodRange(reportPeriod.kind, todayJakarta()));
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
			{#each KINDS as k (k)}<option value={k}>{m.finance.tx.periods[k]}</option>{/each}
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
