<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import type { OpnameItem, StockLineInput } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { apiIn } from '@sa-ecommerce/ui/api.js';
	import { decimalInput, formatDate, formatQty, nativeSelect, stockName } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		item: OpnameItem;
		warehouseId: string;
		busy: boolean;
		onrecord: (line: StockLineInput) => Promise<boolean>;
	}

	let { item, warehouseId, busy, onrecord }: Props = $props();
	const m = $derived(t());
	const mo = $derived(m.opnames);
	const label = $derived(stockName(item.product_name, item.variant_label));
	const id = $derived(`count-${item.variant_id}`);

	let qty = $state('');
	let batchId = $state('');
	let batchCode = $state('');
	let expiry = $state('');

	const batchesQ = createQuery(() => ({
		queryKey: ['inventory', 'batches', item.variant_id, { branch: '' }],
		queryFn: () => apiIn('').admin.inventory.batches(item.variant_id),
		enabled: item.lot_tracked
	}));
	const batches = $derived((batchesQ.data ?? []).filter((b) => b.warehouse_id === warehouseId));
	const valid = $derived(
		decimalInput(qty) !== '' &&
			(!item.lot_tracked ||
				(batchId !== '' && batchId !== 'new') ||
				(batchId === 'new' && !!batchCode.trim() && !!expiry))
	);

	async function record(e: SubmitEvent) {
		e.preventDefault();
		if (!valid) return;
		const line: StockLineInput = { variant_id: item.variant_id, qty: decimalInput(qty) };
		if (item.unit_id) line.unit_id = item.unit_id;
		if (item.lot_tracked) {
			if (batchId === 'new') {
				line.batch_code = batchCode.trim();
				line.expiry_date = expiry;
			} else line.batch_id = batchId;
		}
		if (await onrecord(line)) {
			qty = '';
			batchCode = '';
			expiry = '';
		}
	}
</script>

<li class="rounded-lg border bg-card p-3">
	<form class="flex flex-wrap items-end gap-3" onsubmit={record}>
		<div class="min-w-40 flex-1 self-center">
			<p class="font-medium">{label}</p>
			<p class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
				<span class="font-mono">{item.sku}</span>
				<span>{mo.system}: {formatQty(item.on_hand, locale.current)} {item.unit_code}</span>
				{#if item.counted}<Badge variant="success">{mo.countedLines}</Badge>{/if}
			</p>
		</div>
		{#if item.lot_tracked}
			<div class="space-y-1">
				<label for="{id}-batch" class="text-xs font-medium text-muted-foreground">
					{m.stockDocs.batch}
				</label>
				<select id="{id}-batch" bind:value={batchId} class="{nativeSelect} w-56">
					<option value="" disabled>{m.stockDocs.batch}</option>
					{#each batches as b (b.id)}
						<option value={b.id}>
							{m.stock.batchOption(
								b.batch_code,
								formatDate(b.expiry_date, locale.current),
								formatQty(b.on_hand, locale.current)
							)}
						</option>
					{/each}
					<option value="new">+ {m.stockDocs.batchNew}</option>
				</select>
			</div>
			{#if batchId === 'new'}
				<div class="space-y-1">
					<label for="{id}-code" class="text-xs font-medium text-muted-foreground">
						{m.stock.batchCode}
					</label>
					<Input id="{id}-code" bind:value={batchCode} maxlength={64} class="w-32 font-mono" />
				</div>
				<div class="space-y-1">
					<label for="{id}-exp" class="text-xs font-medium text-muted-foreground">
						{m.stock.expiry}
					</label>
					<Input id="{id}-exp" type="date" bind:value={expiry} class="w-40" />
				</div>
			{/if}
		{/if}
		<div class="flex items-center gap-2">
			<Input
				id="{id}-qty"
				inputmode="decimal"
				bind:value={qty}
				placeholder={mo.counted}
				class="w-24 font-mono"
				aria-label={mo.countOf(label)}
			/>
			<span class="w-10 text-xs text-muted-foreground">{item.unit_code}</span>
			<Button type="submit" variant="outline" disabled={busy || !valid}>{mo.record}</Button>
		</div>
	</form>
</li>
