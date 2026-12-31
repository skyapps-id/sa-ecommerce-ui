<script lang="ts">
	import type { TripStop } from '@sa-ecommerce/api';
	import { cn } from '#lib/utils.js';

	/** One bar per stop: green arrived, red failed, blue on the way. */
	let { stops, class: className }: { stops: TripStop[]; class?: string } = $props();
</script>

<div class={cn('flex gap-1', className)} aria-hidden="true">
	{#each stops as s (s.id)}
		<span
			class="h-2 flex-1 rounded-full {s.status === 'delivered'
				? 'bg-success'
				: s.status === 'failed'
					? 'bg-destructive'
					: s.status === 'heading'
						? 'animate-pulse bg-primary motion-reduce:animate-none'
						: 'bg-muted-foreground/25'}"
		></span>
	{/each}
</div>
