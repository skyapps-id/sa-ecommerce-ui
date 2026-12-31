<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		id: string;
		label: string;
		help?: string;
		error?: string;
		class?: string;
		/** The control; it takes the attributes that tie it to the label and its note. */
		children: Snippet<
			[
				{
					id: string;
					'aria-invalid': 'true' | undefined;
					'aria-describedby': string | undefined;
				}
			]
		>;
	}

	let { id, label, help, error, class: className, children }: Props = $props();
</script>

<div class={cn('space-y-1.5', className)}>
	<Label for={id}>{label}</Label>
	{@render children({
		id,
		'aria-invalid': error ? 'true' : undefined,
		'aria-describedby': error || help ? `${id}-note` : undefined
	})}
	{#if error || help}
		<p id="{id}-note" class={cn('text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>
			{error || help}
		</p>
	{/if}
</div>
