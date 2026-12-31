<script lang="ts">
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import type { BranchFilter } from '#lib/branch-filter.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		filter: BranchFilter;
		onchange?: () => void;
		/** Shows the label above it, in a row where the others have one. */
		labelled?: boolean;
		class?: string;
	}
	let { filter, onchange, labelled = false, class: className }: Props = $props();
	const uid = $props.id();
	const mb = $derived(t().branches);
	const branches = useBranches();
	// Someone of one branch sees that one and has nothing to choose.
	const only = $derived(
		!session.admin?.all_branches && branches.list.length === 1 ? branches.list[0] : undefined
	);
</script>

{#snippet select(size: string | undefined)}
	<select
		id="{uid}-branch"
		aria-label={labelled ? undefined : mb.branch}
		data-branch-filter
		disabled={!!only}
		bind:value={
			() => only?.id ?? filter.id,
			(id) => {
				filter.set(id);
				onchange?.();
			}
		}
		class={cn(nativeSelect, 'min-w-0 truncate', size)}
	>
		{#if !only}<option value="">{mb.all}</option>{/if}
		{#each branches.list as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
	</select>
{/snippet}

{#if labelled}
	<div class={cn('min-w-0 space-y-1.5', className)}>
		<Label for="{uid}-branch">{mb.branch}</Label>
		{@render select('w-full')}
	</div>
{:else}
	{@render select(className)}
{/if}
