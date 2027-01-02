<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { MarketplaceShop } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import AccountSelect from '#lib/components/finance/AccountSelect.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { bufferInput } from '#lib/marketplace.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		/** The shop to set up; without one it connects a new one. */
		shop?: MarketplaceShop;
		onsaved: (shop: MarketplaceShop) => void;
	}
	let { open = $bindable(), shop, onsaved }: Props = $props();
	const m = $derived(t());
	const ms = $derived(m.marketplace.settings);

	let warehouseId = $state('');
	let accountId = $state('');
	let bankId = $state('');
	let pushStock = $state(false);
	let buffer = $state('0');
	let busy = $state(false);
	$effect(() => {
		if (!open) return;
		warehouseId = shop?.warehouse_id ?? '';
		accountId = shop?.cash_account_id ?? '';
		bankId = shop?.bank_account_id ?? '';
		pushStock = shop?.push_stock ?? false;
		buffer = String(shop?.stock_buffer ?? 0);
	});

	const branches = useBranches();
	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', { branch: '' }],
		queryFn: () => api.admin.inventory.warehouses(),
		enabled: open
	}));
	const warehouses = $derived(
		(warehousesQ.data ?? []).filter((w) => w.is_active || w.id === shop?.warehouse_id)
	);
	const branchId = $derived(warehouses.find((w) => w.id === warehouseId)?.branch_id);
	$effect(() => {
		if (open && !warehouseId && warehouses.length) {
			warehouseId = (warehouses.find((w) => w.is_online) ?? warehouses[0]).id;
		}
	});

	const spare = $derived(bufferInput(buffer));
	const ready = $derived(
		!!warehouseId && (!shop || (!!accountId && (!pushStock || spare !== null)))
	);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			if (shop) {
				const next = await api.admin.marketplace.saveShop(shop.id, {
					warehouse_id: warehouseId,
					cash_account_id: accountId,
					bank_account_id: bankId,
					push_stock: pushStock,
					stock_buffer: spare ?? shop.stock_buffer
				});
				open = false;
				toast.success(ms.shopSaved);
				onsaved(next);
				busy = false;
			} else {
				const { url } = await api.admin.marketplace.connect({
					warehouse_id: warehouseId,
					cash_account_id: accountId
				});
				// Stays busy: the browser leaves for Shopee.
				window.location.assign(url);
			}
		} catch (err) {
			toast.error(errorMessage(err));
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{shop ? ms.shopTitle(shop.name) : ms.connectTitle}</Dialog.Title>
			<Dialog.Description>{shop ? ms.shopHelp : ms.connectHelp}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			<div class="space-y-1.5">
				<Label for="shop-warehouse">{ms.warehouse}</Label>
				<select
					id="shop-warehouse"
					bind:value={warehouseId}
					required
					class="{nativeSelect} w-full"
					aria-describedby="shop-warehouse-note"
				>
					{#each warehouses as w (w.id)}
						<option value={w.id}>{branches.place(w)}</option>
					{/each}
				</select>
				<p id="shop-warehouse-note" class="text-xs text-muted-foreground">{ms.warehouseHelp}</p>
			</div>
			<div class="space-y-1.5">
				<AccountSelect
					id="shop-account"
					label={ms.account}
					bind:value={accountId}
					noCash
					branch={branchId}
					required={!!shop}
					none={shop ? undefined : ms.accountAuto}
				/>
				<p class="text-xs text-muted-foreground">{ms.accountHelp}</p>
			</div>
			{#if shop}
				<div class="space-y-1.5">
					<AccountSelect
						id="shop-bank"
						label={ms.bank}
						bind:value={bankId}
						noCash
						branch={branchId}
						exclude={accountId}
						required={false}
						none={ms.bankNone}
					/>
					<p class="text-xs text-muted-foreground">{ms.bankHelp}</p>
				</div>
				<div class="space-y-3 rounded-lg border p-3">
					<div class="flex items-start justify-between gap-4">
						<div class="space-y-0.5">
							<Label for="shop-push">{ms.pushStock}</Label>
							<p id="shop-push-note" class="text-xs text-muted-foreground">{ms.pushStockHelp}</p>
						</div>
						<Switch id="shop-push" bind:checked={pushStock} aria-describedby="shop-push-note" />
					</div>
					{#if pushStock}
						<div class="flex items-start justify-between gap-4 border-t pt-3">
							<div class="space-y-0.5">
								<Label for="shop-buffer">{ms.buffer}</Label>
								<p
									id="shop-buffer-note"
									class="text-xs {spare === null ? 'text-destructive' : 'text-muted-foreground'}"
								>
									{spare === null ? ms.bufferWrong : ms.bufferHelp}
								</p>
							</div>
							<Input
								id="shop-buffer"
								inputmode="numeric"
								bind:value={buffer}
								maxlength={4}
								class="w-20 shrink-0 text-right"
								aria-invalid={spare === null}
								aria-describedby="shop-buffer-note"
							/>
						</div>
					{/if}
				</div>
			{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !ready}>
					{#if shop}{busy ? m.common.saving : m.common.save}{:else}{busy
							? ms.connecting
							: ms.connect}{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
