<script lang="ts">
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		id: string;
		value: string;
		label?: string;
		/** Adds a choice for the company itself, whose value is ''. */
		company?: string;
		help?: string;
		disabled?: boolean;
		/** Reads the label to screen readers only. */
		quiet?: boolean;
		class?: string;
	}
	let {
		id,
		value = $bindable(),
		label,
		company,
		help,
		disabled = false,
		quiet = false,
		class: className
	}: Props = $props();
	const mb = $derived(t().branches);
	const branches = useBranches();
	// Whose document it is always shows, also to someone with nothing to choose.
	const only = $derived(company === undefined && branches.list.length === 1 && !!session.admin);
</script>

{#if branches.known}
	<div class={cn('min-w-0 space-y-1.5', className)}>
		<Label for={id} class={quiet ? 'sr-only' : undefined}>{label ?? mb.branch}</Label>
		<select
			{id}
			bind:value
			disabled={disabled || only}
			class="{nativeSelect} w-full"
			aria-describedby={help ? `${id}-help` : undefined}
		>
			{#if company !== undefined}<option value="">{company}</option>{/if}
			{#each branches.list as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
		</select>
		{#if help}<p id="{id}-help" class="text-xs text-muted-foreground">{help}</p>{/if}
	</div>
{/if}
