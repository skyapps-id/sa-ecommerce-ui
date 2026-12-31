<script lang="ts">
	import type { LedgerCashFlow } from '@sa-ecommerce/api';
	import { cents, formatLedger } from '#lib/ledger.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	let { flow }: { flow: LedgerCashFlow } = $props();
	const ma = $derived(t().accounting);
	const mc = $derived(ma.cashFlow);
	const steps = $derived([
		{ title: mc.operating, help: ma.explain.operating, amount: flow.operating.total },
		{ title: mc.investing, help: ma.explain.investing, amount: flow.investing.total },
		{ title: mc.financing, help: ma.explain.financing, amount: flow.financing.total }
	]);
	const signed = (v: string) => (cents(v) > 0n ? '+' : '') + formatLedger(v);
</script>

<!-- From the cash at the start, step by step, to the cash at the end. -->
<dl class="text-sm">
	<div class="flex items-baseline justify-between gap-3 pb-3">
		<dt>{mc.opening}</dt>
		<dd class="shrink-0 font-medium tabular-nums">{formatLedger(flow.opening)}</dd>
	</div>
	{#each steps as s (s.title)}
		<div class="flex items-start justify-between gap-3 border-t py-2.5">
			<dt class="min-w-0">
				{s.title}
				<span class="block text-xs text-muted-foreground">{s.help}</span>
			</dt>
			<dd
				class={cn(
					'shrink-0 font-medium tabular-nums',
					cents(s.amount) > 0n && 'text-success-text',
					cents(s.amount) < 0n && 'text-destructive',
					cents(s.amount) === 0n && 'text-muted-foreground'
				)}
			>
				{signed(s.amount)}
			</dd>
		</div>
	{/each}
	<div class="flex items-baseline justify-between gap-3 border-t pt-3 font-semibold">
		<dt>{mc.closing}</dt>
		<dd class="shrink-0 text-lg tracking-tight tabular-nums">{formatLedger(flow.closing)}</dd>
	</div>
</dl>
