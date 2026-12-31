<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		label: string;
		/** undefined while loading. */
		value: string | undefined;
		tone?: string;
		children?: Snippet;
	}
	let { label, value, tone = '', children }: Props = $props();
</script>

<div class="rounded-xl border bg-card p-4 shadow-xs">
	<p class="text-sm text-muted-foreground">{label}</p>
	{#if value === undefined}
		<Skeleton class="mt-1 h-8 w-32" />
	{:else}
		<p class={cn('mt-0.5 text-2xl font-semibold tracking-tight tabular-nums', tone)}>{value}</p>
		{#if children}
			<div class="mt-1 text-xs text-muted-foreground">{@render children()}</div>
		{/if}
	{/if}
</div>
