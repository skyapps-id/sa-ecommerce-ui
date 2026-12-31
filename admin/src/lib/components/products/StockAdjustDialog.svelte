<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdjustmentReason, QuickAdjustInput } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, apiIn, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import type { StockTarget } from '#lib/products.js';
	import { decimalInput, formatDate, formatQty, nativeSelect } from '#lib/stock.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		variant: StockTarget | null;
		/** Whose stock; without it the branch chosen at the top. */
		branch?: string;
	}

	let { open = $bindable(), variant, branch }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.stock);

	const ADD: AdjustmentReason[] = ['found', 'opening'];
	const REMOVE: AdjustmentReason[] = ['damage', 'loss', 'scrap', 'expiry'];

	let reason = $state<AdjustmentReason>('found');
	let qty = $state('');
	let cost = $state('');
	let warehouseId = $state('');
	let batchId = $state('');
	let batchCode = $state('');
	let expiry = $state('');
	let note = $state('');
	let costError = $state('');

	$effect(() => {
		if (!open) return;
		reason = 'found';
		qty = cost = batchId = batchCode = expiry = note = costError = '';
		warehouseId = '';
	});

	const branches = useBranches();
	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', { branch }],
		queryFn: () => apiIn(branch).admin.inventory.warehouses(),
		enabled: open
	}));
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));
	const online = $derived(warehouses.find((w) => w.is_online));
	$effect(() => {
		if (open && !warehouseId && online) warehouseId = online.id;
	});

	const adds = $derived(ADD.includes(reason));
	const lot = $derived(!!variant?.lotTracked);

	const batchesQ = createQuery(() => ({
		queryKey: ['inventory', 'batches', variant?.id, { branch }],
		queryFn: () => apiIn(branch).admin.inventory.batches(variant!.id),
		enabled: open && lot && !!variant
	}));
	const batches = $derived((batchesQ.data ?? []).filter((b) => b.warehouse_id === warehouseId));

	const amount = $derived(decimalInput(qty));
	const n = $derived(Number(amount) || 0);
	const onOnline = $derived(!!online && warehouseId === online.id);
	const available = $derived((variant?.stockOnHand ?? 0) - (variant?.stockReserved ?? 0));
	const after = $derived((variant?.stockOnHand ?? 0) + (adds ? n : -n));
	const tooLow = $derived(onOnline && !adds && !lot && n > available);
	const needsBatch = $derived(lot && adds && (!batchCode.trim() || !expiry));
	const canSave = $derived(n > 0 && !tooLow && !needsBatch && !!warehouseId);

	const save = createMutation(() => ({
		mutationFn: () => {
			const input: QuickAdjustInput = {
				reason,
				qty: amount,
				warehouse_id: warehouseId,
				notes: note.trim()
			};
			const c = decimalInput(cost);
			if (adds && c) input.unit_cost = c;
			if (lot && adds) {
				input.batch_code = batchCode.trim();
				input.expiry_date = expiry;
			} else if (lot && batchId) {
				input.batch_id = batchId;
			}
			return api.admin.inventory.quickAdjust(variant!.id, input);
		},
		onSuccess: (doc) => {
			queryClient.invalidateQueries({ queryKey: ['products'] });
			queryClient.invalidateQueries({ queryKey: ['inventory'] });
			toast.success(ms.updated(doc.number ?? ''));
			open = false;
		},
		onError: (e) => {
			if (e instanceof ApiError && e.code === 'COST_REQUIRED') {
				costError = ms.unitCostRequired;
				return;
			}
			toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		costError = '';
		if (canSave) save.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{ms.title}</Dialog.Title>
				<Dialog.Description>
					{ms.summary(
						variant?.label || m.productForm.variant,
						variant?.stockOnHand ?? 0,
						variant?.stockReserved ?? 0
					)}
				</Dialog.Description>
			</Dialog.Header>

			{#if lot}
				<p class="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{ms.lotHint}</p>
			{/if}

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="adj-reason">{ms.reason}</Label>
					<select id="adj-reason" bind:value={reason} class="{nativeSelect} w-full">
						<optgroup label={ms.addGroup}>
							{#each ADD as r (r)}<option value={r}>{ms.reasons[r]}</option>{/each}
						</optgroup>
						<optgroup label={ms.removeGroup}>
							{#each REMOVE as r (r)}<option value={r}>{ms.reasons[r]}</option>{/each}
						</optgroup>
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="adj-warehouse">{ms.warehouse}</Label>
					<select id="adj-warehouse" bind:value={warehouseId} class="{nativeSelect} w-full">
						{#each warehouses as w (w.id)}
							<option value={w.id}>
								{branches.place(w)}{w.is_online ? ` (${ms.online})` : ''}
							</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="adj-qty">
						{ms.qty}{variant?.unitCode ? ` (${variant.unitCode})` : ''}
					</Label>
					<Input
						id="adj-qty"
						inputmode="decimal"
						bind:value={qty}
						class="font-mono"
						aria-invalid={tooLow}
						aria-describedby="adj-after"
					/>
				</div>
				{#if adds}
					<div class="space-y-1.5">
						<Label for="adj-cost">{ms.unitCost}</Label>
						<Input
							id="adj-cost"
							inputmode="decimal"
							bind:value={cost}
							placeholder="0"
							class="font-mono"
							aria-invalid={!!costError}
							aria-describedby="adj-cost-hint"
						/>
					</div>
				{/if}
			</div>
			{#if adds}
				<p
					id="adj-cost-hint"
					class="-mt-2 text-xs {costError ? 'text-destructive' : 'text-muted-foreground'}"
				>
					{costError || ms.unitCostHint}
				</p>
			{/if}

			{#if lot && adds}
				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="adj-batch-code">{ms.batchCode}</Label>
						<Input id="adj-batch-code" bind:value={batchCode} maxlength={64} class="font-mono" />
					</div>
					<div class="space-y-1.5">
						<Label for="adj-expiry">{ms.expiry}</Label>
						<Input id="adj-expiry" type="date" bind:value={expiry} />
					</div>
				</div>
			{:else if lot}
				<div class="space-y-1.5">
					<Label for="adj-batch">{ms.batch}</Label>
					<select id="adj-batch" bind:value={batchId} class="{nativeSelect} w-full">
						<option value="">{ms.batchAuto}</option>
						{#each batches as b (b.id)}
							<option value={b.id}>
								{ms.batchOption(
									b.batch_code,
									formatDate(b.expiry_date, locale.current),
									formatQty(b.on_hand, locale.current)
								)}
							</option>
						{/each}
					</select>
				</div>
			{/if}

			{#if onOnline && n > 0}
				<p id="adj-after" class="text-xs {tooLow ? 'text-destructive' : 'text-muted-foreground'}">
					{#if tooLow}
						{ms.tooLow(available)}
					{:else}
						{ms.after} <span class="font-mono">{formatQty(after, locale.current)}</span>.
					{/if}
				</p>
			{/if}

			<div class="space-y-1.5">
				<Label for="adj-note">{ms.note}</Label>
				<Input id="adj-note" bind:value={note} maxlength={500} placeholder={ms.notePlaceholder} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={!canSave || save.isPending}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
