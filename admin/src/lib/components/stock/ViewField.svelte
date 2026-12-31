<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		label: string;
		/** Empty shows a dash. */
		value?: string | null;
		href?: string;
		/** Extra classes for the box, e.g. right-aligned amounts. */
		class?: string;
		/** Extra classes for the whole field, e.g. a column span. */
		wrapClass?: string;
		/** Shown in place of the value, e.g. several links. */
		children?: Snippet;
	}

	let { label, value, href, class: className, wrapClass, children }: Props = $props();
</script>

<!-- A form field that can only be read: same place and size as the input it replaces. -->
<div class={cn('min-w-0 space-y-1.5', wrapClass)}>
	<dt class="text-sm leading-none font-medium">{label}</dt>
	<dd
		class={cn(
			'flex min-h-9 items-center rounded-md border bg-muted/40 px-3 py-1.5 text-sm wrap-anywhere',
			!value && !children && 'text-muted-foreground',
			className
		)}
	>
		{#if children}
			{@render children()}
		{:else if href && value}
			<a {href} class="hover:underline">{value}</a>
		{:else}{value || '-'}{/if}
	</dd>
</div>
