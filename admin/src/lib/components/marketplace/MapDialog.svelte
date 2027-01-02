<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { MarketplaceListing, MarketplaceMapInput, StockRow } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import VariantPicker from '#lib/components/stock/VariantPicker.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { stockName } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		listing?: MarketplaceListing;
		/** Where the shop sends from: the stock shown is there. */
		warehouseId?: string;
		ondone: () => void;
	}
	let { open = $bindable(), listing, warehouseId, ondone }: Props = $props();
	const m = $derived(t());
	const mp = $derived(m.marketplace.products);

	let chosen = $state.raw<StockRow | undefined>();
	let busy = $state(false);
	$effect(() => {
		if (open) chosen = undefined;
	});

	async function save(input: MarketplaceMapInput, message: string) {
		if (!listing) return;
		busy = true;
		try {
			await api.admin.marketplace.mapListing(listing.id, input);
			open = false;
			toast.success(message);
			ondone();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mp.mapTitle}</Dialog.Title>
			<Dialog.Description>{mp.mapHelp}</Dialog.Description>
		</Dialog.Header>
		{#if listing}
			<div class="min-w-0 space-y-4">
				<dl class="divide-y rounded-lg border text-sm">
					{@render item(
						mp.theirs,
						[listing.name, listing.variation].filter(Boolean).join(' · '),
						listing.sku || mp.noSku
					)}
					{#if chosen}
						{@render item(
							mp.chosen,
							stockName(chosen.product_name, chosen.variant_label),
							chosen.sku
						)}
					{:else if listing.variant_id}
						{@render item(mp.now, listing.product, listing.variant_sku)}
					{/if}
				</dl>
				<VariantPicker {warehouseId} onpick={(r) => (chosen = r)} browse={false} />
				<Dialog.Footer>
					{#if listing.variant_id}
						<Button
							variant="ghost"
							class="text-destructive hover:text-destructive sm:mr-auto"
							disabled={busy}
							onclick={() => save({ variant_id: null }, mp.removed)}
						>
							{mp.remove}
						</Button>
					{/if}
					{#if listing.variant_id && listing.sku && listing.sku !== listing.variant_sku}
						<Button
							variant="outline"
							disabled={busy}
							onclick={() => save({ automatic: true }, mp.auto)}
						>
							{mp.automatic}
						</Button>
					{/if}
					<Button
						disabled={busy || !chosen}
						onclick={() => save({ variant_id: chosen?.variant_id }, mp.saved)}
					>
						{busy ? m.common.saving : m.common.save}
					</Button>
				</Dialog.Footer>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

{#snippet item(label: string, name: string, sku: string)}
	<div class="p-3">
		<dt class="text-xs text-muted-foreground">{label}</dt>
		<dd class="font-medium wrap-anywhere">{name}</dd>
		<dd class="font-mono text-xs text-muted-foreground">{sku}</dd>
	</div>
{/snippet}
