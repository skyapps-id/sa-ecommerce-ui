<script lang="ts">
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	/** Where a row belongs, as a note under its number; without a name it is the company's. */
	let { name, class: className }: { name?: string; class?: string } = $props();
	const mb = $derived(t().branches);
</script>

<p class={cn('flex min-w-0 items-center gap-1 text-xs text-muted-foreground', className)}>
	<Building2Icon class="size-3 shrink-0" aria-hidden="true" />
	<span class="sr-only">{mb.branch}:</span>
	<span class="truncate">{name || mb.company}</span>
</p>
