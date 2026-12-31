<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		label: string;
		value: string;
		tone?: string;
		note?: string;
		children: Snippet;
	}
	let { label, value, tone = '', note, children }: Props = $props();
</script>

<!-- The answer of a statement first, before its table. -->
<section
	class="grid gap-x-10 gap-y-5 rounded-xl border bg-card p-5 shadow-xs lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center"
>
	<div class="min-w-0">
		<p class="text-muted-foreground">{label}</p>
		<p class={cn('mt-1 text-3xl font-bold tracking-tight tabular-nums', tone)}>{value}</p>
		{#if note}<p class="mt-1 text-sm text-muted-foreground">{note}</p>{/if}
	</div>
	<div class="min-w-0">{@render children()}</div>
</section>
