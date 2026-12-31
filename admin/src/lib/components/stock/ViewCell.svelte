<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		/** Named by the table header on wide screens, beside the value on phones. */
		label: string;
		left?: boolean;
		class?: string;
		children: Snippet;
	}

	let { label, left = false, class: className, children }: Props = $props();
</script>

<div
	class={cn(
		'flex items-baseline justify-between gap-2 tabular-nums md:block',
		!left && 'md:text-right',
		className
	)}
>
	<span class="text-xs text-muted-foreground md:hidden">{label}</span>
	<span>{@render children()}</span>
</div>
