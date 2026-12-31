<script lang="ts">
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import type { useWarehouseChoice } from '#lib/branches.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		id: string;
		value: string;
		/** From `useWarehouseChoice`: the warehouses of the chosen branch. */
		from: ReturnType<typeof useWarehouseChoice>;
		label?: string;
		disabled?: boolean;
	}
	let { id, value = $bindable(), from, label, disabled = false }: Props = $props();
	const m = $derived(t());
</script>

<div class="min-w-0 space-y-1.5">
	<Label for={id}>{label ?? m.stockDocs.warehouse}</Label>
	<select
		{id}
		bind:value
		disabled={disabled || from.none}
		required
		class="{nativeSelect} w-full"
		aria-describedby={from.none ? `${id}-none` : undefined}
	>
		{#each from.list as w (w.id)}
			<option value={w.id}>{w.name}{w.is_online ? ` (${m.stock.online})` : ''}</option>
		{/each}
	</select>
	{#if from.none}
		<p id="{id}-none" class="text-xs text-destructive">{m.branches.noWarehouse}</p>
	{/if}
</div>
