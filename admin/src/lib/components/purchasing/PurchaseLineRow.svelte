<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import type { PurchaseLine } from '@sa-ecommerce/api';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PurchaseLineDraft } from '#lib/purchasing.js';
	import { formatCost, formatQty, nativeSelect } from '#lib/stock.js';
	import { formatRupiah } from '#lib/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		line: PurchaseLineDraft;
		index: number;
		/** The server's pricing of this line, when the form could be priced. */
		priced?: PurchaseLine;
		errors: Record<string, string>;
		onremove: () => void;
	}

	let { line = $bindable(), index, priced, errors, onremove }: Props = $props();

	const mp = $derived(t().purchasing);
	const unit = $derived(line.units.find((u) => u.id === line.unitId));
	const baseCode = $derived(line.units[0]?.code ?? '');
	const id = $derived(`pl-${line.key}`);
	const err = (field: string) => errors[`lines[${index}].${field}`];
	const label = 'text-xs font-medium text-muted-foreground';
</script>

<li class="rounded-lg border bg-card p-3">
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<p class="font-medium">{line.label}</p>
			<p class="font-mono text-xs text-muted-foreground">
				{line.sku}{unit && unit.factor !== '1'
					? ` · 1 ${unit.code} = ${formatQty(unit.factor, locale.current)} ${baseCode}`
					: ''}
			</p>
		</div>
		<div class="flex items-start gap-2">
			{#if priced}
				<div class="text-right text-sm">
					<p class="font-medium tabular-nums">{formatRupiah(priced.line_amount)}</p>
					<p class="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
						{mp.costBase(baseCode)}
						{formatCost(priced.unit_cost_base, locale.current)}
					</p>
				</div>
			{/if}
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				class="text-muted-foreground"
				aria-label={mp.removeLine(line.label)}
				onclick={onremove}
			>
				<XIcon aria-hidden="true" />
			</Button>
		</div>
	</div>

	<div
		class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1fr_1.4fr] lg:grid-cols-[0.8fr_0.9fr_0.7fr_1.2fr_1.3fr]"
	>
		<div class="space-y-1">
			<label for="{id}-qty" class={label}>{mp.qty}</label>
			<Input
				id="{id}-qty"
				inputmode="decimal"
				bind:value={line.qty}
				class="font-mono"
				aria-invalid={!!err('qty')}
			/>
		</div>
		<div class="space-y-1">
			<label for="{id}-unit" class={label}>{mp.unit}</label>
			<select
				id="{id}-unit"
				bind:value={line.unitId}
				class="{nativeSelect} w-full"
				disabled={line.units.length < 2}
			>
				{#each line.units as u (u.id)}<option value={u.id}>{u.code}</option>{/each}
			</select>
		</div>
		<div class="space-y-1">
			<label for="{id}-bonus" class={label} title={mp.bonusHint}>{mp.bonus}</label>
			<Input
				id="{id}-bonus"
				inputmode="decimal"
				bind:value={line.bonus}
				placeholder="0"
				class="font-mono"
				aria-invalid={!!err('bonus_qty')}
			/>
		</div>
		<div class="space-y-1">
			<label for="{id}-price" class={label}>
				{mp.price}{unit ? ` (${unit.code})` : ''}
			</label>
			<Input
				id="{id}-price"
				inputmode="decimal"
				bind:value={line.price}
				class="font-mono"
				aria-invalid={!!err('unit_price')}
			/>
		</div>
		<div class="col-span-2 space-y-1 sm:col-span-4 lg:col-span-1">
			<label for="{id}-disc" class={label}>{mp.lineDiscount}</label>
			<div class="flex">
				<select
					bind:value={line.discountKind}
					aria-label={mp.lineDiscount}
					class="{nativeSelect} w-[4.5rem] shrink-0 rounded-r-none border-r-0"
				>
					<option value="amount">Rp</option>
					<option value="percent">%</option>
				</select>
				<Input
					id="{id}-disc"
					inputmode="decimal"
					bind:value={line.discount}
					placeholder="0"
					class="rounded-l-none font-mono"
					aria-invalid={!!err('discount_value')}
				/>
			</div>
		</div>
	</div>

	{#if line.lotTracked}
		<div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
			<div class="space-y-1">
				<label for="{id}-batch" class={label}>{mp.batchCode}</label>
				<Input
					id="{id}-batch"
					bind:value={line.batchCode}
					maxlength={64}
					class="font-mono"
					aria-invalid={!!err('batch_code')}
				/>
			</div>
			<div class="space-y-1">
				<label for="{id}-exp" class={label}>{mp.expiry}</label>
				<Input id="{id}-exp" type="date" bind:value={line.expiry} />
			</div>
		</div>
	{/if}

	{#each Object.entries(errors).filter(([k]) => k.startsWith(`lines[${index}]`)) as [k, v] (k)}
		<p class="mt-2 text-xs text-destructive">{v}</p>
	{/each}
</li>
