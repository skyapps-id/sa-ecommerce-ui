<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDate, formatQty, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		id: string;
		variantId: string;
		warehouseId: string;
		value: string;
	}

	let { id, variantId, warehouseId, value = $bindable() }: Props = $props();
	const m = $derived(t());

	const batchesQ = createQuery(() => ({
		queryKey: ['inventory', 'batches', variantId],
		queryFn: () => api.admin.inventory.batches(variantId)
	}));
	const batches = $derived(
		(batchesQ.data ?? []).filter((b) => b.warehouse_id === warehouseId && Number(b.on_hand) > 0)
	);
</script>

<select {id} bind:value class="{nativeSelect} w-full">
	<option value="" disabled>{m.purchaseReturns.pickBatch}</option>
	{#each batches as b (b.id)}
		<option value={b.id}>
			{m.stock.batchOption(
				b.batch_code,
				formatDate(b.expiry_date, locale.current),
				formatQty(b.on_hand, locale.current)
			)}
		</option>
	{/each}
</select>
