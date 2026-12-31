<script lang="ts">
	import type { TripStop } from '@sa-ecommerce/api';

	/** What to hand over at one stop. */
	let { stop }: { stop: TripStop } = $props();
</script>

<ul class="space-y-1 text-note">
	{#each stop.order.items as it, i (i)}
		<li class="flex justify-between gap-3">
			<span class="min-w-0 wrap-break-word">
				{it.product_name}{it.variant_label ? ` (${it.variant_label})` : ''}
			</span>
			<span class="shrink-0 font-semibold tabular-nums">×{it.quantity}</span>
		</li>
	{/each}
</ul>
