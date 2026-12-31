<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import XIcon from '@lucide/svelte/icons/x';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { apiIn } from '@sa-ecommerce/ui/api.js';
	import { ADD_REASONS, adds, DOC_GRID, REMOVE_REASONS, type DocLine } from '#lib/stockdocs.js';
	import { formatDate, formatQty, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		line: DocLine;
		index: number;
		kind: 'adjustment' | 'transfer';
		/** Where existing batches are picked from. */
		warehouseId: string;
		errors: Record<string, string>;
		onremove: () => void;
		/** Enter in the quantity: on to the next item. */
		ondone?: () => void;
	}

	let { line = $bindable(), index, kind, warehouseId, errors, onremove, ondone }: Props = $props();

	const m = $derived(t());
	const md = $derived(m.stockDocs);
	const ms = $derived(m.stock);

	const incoming = $derived(kind === 'adjustment' && adds(line.reason));
	const pickBatch = $derived(line.lotTracked && !incoming);

	const batchesQ = createQuery(() => ({
		queryKey: ['inventory', 'batches', line.variantId, { branch: '' }],
		queryFn: () => apiIn('').admin.inventory.batches(line.variantId),
		enabled: pickBatch
	}));
	const batches = $derived((batchesQ.data ?? []).filter((b) => b.warehouse_id === warehouseId));
	const unit = $derived(line.units.find((u) => u.id === line.unitId));
	const id = $derived(`line-${line.key}`);
	const err = (field: string) => errors[`lines[${index}].${field}`];
	// Labels show on phones; on wider screens the table header names the columns.
	const label = 'text-xs font-medium text-muted-foreground md:sr-only';
	const lotLabel = 'text-xs font-medium text-muted-foreground';
</script>

<li class="border-b px-3 py-2.5 last:border-b-0">
	<div class={cn('grid grid-cols-2 gap-2', DOC_GRID[kind])}>
		<div class="col-span-2 flex min-w-0 items-start justify-between gap-2 md:col-span-1">
			<div class="min-w-0">
				<p class="truncate font-medium" title={line.label}>{line.label}</p>
				<p class="truncate font-mono text-xs text-muted-foreground">
					{line.sku}{unit && unit.factor !== '1'
						? ` · 1 ${unit.code} = ${formatQty(unit.factor, locale.current)} ${line.units[0]?.code}`
						: ''}
				</p>
			</div>
			{@render remove('md:hidden')}
		</div>
		{#if kind === 'adjustment'}
			<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
				<label for="{id}-reason" class={label}>{md.reason}</label>
				<select id="{id}-reason" bind:value={line.reason} class="{nativeSelect} w-full">
					<optgroup label={ms.addGroup}>
						{#each ADD_REASONS as r (r)}<option value={r}>{ms.reasons[r]}</option>{/each}
					</optgroup>
					<optgroup label={ms.removeGroup}>
						{#each REMOVE_REASONS as r (r)}<option value={r}>{ms.reasons[r]}</option>{/each}
					</optgroup>
				</select>
			</div>
		{/if}
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-qty" class={label}>{md.qty}</label>
			<Input
				id="{id}-qty"
				inputmode="decimal"
				bind:value={line.qty}
				class="text-right font-mono"
				aria-invalid={!!err('qty')}
				onkeydown={(e) => {
					if (e.key !== 'Enter') return;
					e.preventDefault();
					ondone?.();
				}}
			/>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-unit" class={label}>{md.unit}</label>
			<select
				id="{id}-unit"
				bind:value={line.unitId}
				class="{nativeSelect} w-full"
				disabled={line.units.length < 2}
			>
				{#each line.units as u (u.id)}<option value={u.id}>{u.code}</option>{/each}
			</select>
		</div>
		{#if incoming}
			<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
				<label for="{id}-cost" class={label}>{md.cost}</label>
				<Input
					id="{id}-cost"
					inputmode="decimal"
					bind:value={line.cost}
					placeholder={md.costAuto}
					title={md.costHint}
					class="text-right font-mono placeholder:font-sans"
					aria-invalid={!!err('unit_cost')}
				/>
			</div>
		{:else if kind === 'adjustment'}
			<!-- Outgoing stock leaves at its own cost. -->
			<span class="hidden pt-2 text-right text-muted-foreground md:block">-</span>
		{/if}
		<div class="hidden md:block md:pt-0.5">{@render remove('')}</div>
	</div>

	{#if line.lotTracked}
		<div class="mt-2 grid grid-cols-2 gap-2 md:max-w-md">
			{#if incoming}
				<div class="space-y-1">
					<label for="{id}-batch" class={lotLabel}>
						{md.batchNew}
					</label>
					<Input id="{id}-batch" bind:value={line.batchCode} maxlength={64} class="font-mono" />
				</div>
				<div class="space-y-1">
					<label for="{id}-exp" class={lotLabel}>
						{md.expiry}
					</label>
					<Input id="{id}-exp" type="date" bind:value={line.expiry} />
				</div>
			{:else}
				<div class="col-span-2 space-y-1">
					<label for="{id}-batch" class={lotLabel}>
						{md.batch}
					</label>
					<select id="{id}-batch" bind:value={line.batchId} class="{nativeSelect} w-full">
						<option value="">{md.batchAuto}</option>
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
		</div>
	{/if}

	{#each Object.entries(errors).filter(([k]) => k.startsWith(`lines[${index}]`)) as [k, v] (k)}
		<p class="mt-1.5 text-xs text-destructive">{v}</p>
	{/each}
</li>

{#snippet remove(className: string)}
	<Button
		type="button"
		variant="ghost"
		size="icon-sm"
		class={cn('text-muted-foreground', className)}
		aria-label={md.removeLine(line.label)}
		onclick={onremove}
	>
		<XIcon aria-hidden="true" />
	</Button>
{/snippet}
