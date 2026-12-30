<script lang="ts">
	import StarIcon from '@lucide/svelte/icons/star';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	/** Five stars, filled up to value; a part of a star shows as part of one. */
	let { value, class: className }: { value: number; class?: string } = $props();
</script>

<span
	class={cn('relative inline-flex shrink-0', className)}
	role="img"
	aria-label={t().reviews.stars(value)}
>
	<span class="flex text-border">
		{#each { length: 5 }, i (i)}<StarIcon class="size-4 shrink-0 fill-current" />{/each}
	</span>
	<span
		class="absolute inset-y-0 left-0 flex overflow-hidden text-amber-500"
		style:width="{value * 20}%"
	>
		{#each { length: 5 }, i (i)}<StarIcon class="size-4 shrink-0 fill-current" />{/each}
	</span>
</span>
