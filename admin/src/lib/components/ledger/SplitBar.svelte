<script lang="ts">
	import { cents, formatLedger } from '#lib/ledger.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Part {
		label: string;
		amount: string;
		/** Background class of the segment and its key. */
		color: string;
		/** Shown before the amount, e.g. its share. */
		note?: string;
	}
	let { parts }: { parts: Part[] } = $props();

	const size = (amount: string) => Math.max(0, Number(cents(amount)));
	const total = $derived(parts.reduce((n, p) => n + size(p.amount), 0));
	const drawn = $derived(parts.filter((p) => size(p.amount) > 0));
</script>

<!-- One bar split into named parts; the list carries the same figures as text. -->
<div class="flex h-4 gap-0.5 overflow-hidden rounded-md" aria-hidden="true">
	{#each drawn as p (p.label)}
		<div
			class={cn('h-full min-w-1', p.color)}
			style:width="{(size(p.amount) / total) * 100}%"
			title="{p.label}: {formatLedger(p.amount)}"
		></div>
	{:else}
		<div class="h-full w-full bg-muted"></div>
	{/each}
</div>
<ul class="mt-3 space-y-1.5 text-sm">
	{#each parts as p (p.label)}
		<li class="flex items-baseline justify-between gap-3">
			<span class="flex min-w-0 items-baseline gap-2">
				<span class={cn('size-2.5 shrink-0 rounded-xs', p.color)} aria-hidden="true"></span>
				{p.label}
			</span>
			<span class="shrink-0 tabular-nums">
				{#if p.note}<span class="mr-2 text-muted-foreground">{p.note}</span>{/if}
				<span class={cn('font-medium', p.amount.startsWith('-') && 'text-destructive')}>
					{formatLedger(p.amount)}
				</span>
			</span>
		</li>
	{/each}
</ul>
