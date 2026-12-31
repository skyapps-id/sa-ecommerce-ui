<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import type { PurchaseLine } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { LINE_GRID, lastPriceIn, type PurchaseLineDraft } from '#lib/purchasing.js';
	import { formatCost, formatQty, nativeSelect } from '#lib/stock.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		line: PurchaseLineDraft;
		index: number;
		/** The server's pricing of this line, when the form could be priced. */
		priced?: PurchaseLine;
		errors: Record<string, string>;
		onremove: () => void;
		/** Enter in the quantity: on to the next item. */
		ondone?: () => void;
	}

	let { line = $bindable(), index, priced, errors, onremove, ondone }: Props = $props();

	const mp = $derived(t().purchasing);
	const unit = $derived(line.units.find((u) => u.id === line.unitId));
	const baseCode = $derived(line.units[0]?.code ?? '');
	const id = $derived(`pl-${line.key}`);
	const err = (field: string) => errors[`lines[${index}].${field}`];
	const lineErrors = $derived(
		Object.entries(errors).filter(([k]) => k.startsWith(`lines[${index}]`))
	);
	// Labels show on phones, where each line is a small card; on wider screens
	// the column header above the list names them.
	const label = 'text-xs font-medium text-muted-foreground md:sr-only';
	const field = 'font-mono';
	const lastPrice = $derived(lastPriceIn(line));

	// Until the admin types a price, it follows the last purchase price in the chosen unit.
	function unitChanged() {
		if (line.priceAuto && line.lastCost) line.price = lastPriceIn(line);
	}
</script>

<li class="border-b px-3 py-2.5 last:border-b-0">
	<div class={cn('grid grid-cols-2 gap-2', LINE_GRID)}>
		<div class="col-span-2 flex min-w-0 items-start justify-between gap-2 md:col-span-1">
			<div class="min-w-0">
				<p class="truncate font-medium" title={line.label}>{line.label}</p>
				<p class="truncate font-mono text-xs text-muted-foreground">
					{line.sku}{unit && unit.factor !== '1'
						? ` · 1 ${unit.code} = ${formatQty(unit.factor, locale.current)} ${baseCode}`
						: ''}
				</p>
				{#if priced}
					<p class="truncate text-xs text-muted-foreground tabular-nums">
						{mp.costBase(baseCode)}: {formatCost(priced.unit_cost_base, locale.current)}
					</p>
				{/if}
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				class="text-muted-foreground md:hidden"
				aria-label={mp.removeLine(line.label)}
				onclick={onremove}
			>
				<XIcon aria-hidden="true" />
			</Button>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-qty" class={label}>{mp.qty}</label>
			<Input
				id="{id}-qty"
				inputmode="decimal"
				bind:value={line.qty}
				class={cn(field, 'text-right')}
				aria-invalid={!!err('qty')}
				onkeydown={(e) => {
					if (e.key !== 'Enter') return;
					e.preventDefault();
					ondone?.();
				}}
			/>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-bonus" class={label}>{mp.bonus}</label>
			<Input
				id="{id}-bonus"
				inputmode="decimal"
				bind:value={line.bonus}
				placeholder="0"
				title={mp.bonusHint}
				class={cn(field, 'text-right')}
				aria-invalid={!!err('bonus_qty')}
			/>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-unit" class={label}>{mp.unit}</label>
			<select
				id="{id}-unit"
				bind:value={line.unitId}
				onchange={unitChanged}
				class={cn(nativeSelect, 'w-full')}
				disabled={line.units.length < 2}
			>
				{#each line.units as u (u.id)}<option value={u.id}>{u.code}</option>{/each}
			</select>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-price" class={label}>{mp.price}</label>
			<Input
				id="{id}-price"
				inputmode="decimal"
				bind:value={line.price}
				oninput={() => (line.priceAuto = false)}
				class={cn(field, 'text-right')}
				aria-invalid={!!err('unit_price')}
				aria-describedby={lastPrice ? `${id}-last` : undefined}
			/>
			{#if lastPrice}
				<button
					type="button"
					id="{id}-last"
					class="block w-full truncate text-right text-[11px] text-muted-foreground hover:text-foreground md:mt-1"
					title={mp.useLastPrice}
					onclick={() => {
						line.price = lastPrice;
						line.priceAuto = true;
					}}
				>
					{mp.lastPrice(formatCost(lastPrice, locale.current))}
				</button>
			{/if}
		</div>
		<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
			<label for="{id}-disc" class={label}>{mp.lineDiscount}</label>
			<div class="flex">
				<Input
					id="{id}-disc"
					inputmode="decimal"
					bind:value={line.discount}
					placeholder="0"
					class={cn(field, 'rounded-r-none text-right')}
					aria-invalid={!!err('discount_value')}
				/>
				<select
					bind:value={line.discountKind}
					aria-label="{mp.lineDiscount} Rp/%"
					class={cn(
						nativeSelect,
						'w-17 shrink-0 rounded-l-none border-l-0 bg-muted/40 text-muted-foreground'
					)}
				>
					<option value="amount">Rp</option>
					<option value="percent">%</option>
				</select>
			</div>
		</div>
		<div
			class="col-span-2 flex items-baseline justify-between gap-2 md:col-span-1 md:block md:pt-2 md:text-right"
		>
			<span class="text-xs text-muted-foreground md:hidden">{mp.amount}</span>
			{#if priced}
				<span class="font-medium tabular-nums">{formatRupiah(priced.line_amount)}</span>
			{:else}
				<span class="text-muted-foreground">-</span>
			{/if}
		</div>
		<div class="hidden md:block md:pt-0.5">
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

	{#if line.lotTracked}
		<div class="mt-2 grid grid-cols-2 gap-2 md:max-w-md">
			<div class="space-y-1">
				<label for="{id}-batch" class="text-xs font-medium text-muted-foreground">
					{mp.batchCode}
				</label>
				<Input
					id="{id}-batch"
					bind:value={line.batchCode}
					maxlength={64}
					class={field}
					aria-invalid={!!err('batch_code')}
				/>
			</div>
			<div class="space-y-1">
				<label for="{id}-exp" class="text-xs font-medium text-muted-foreground">{mp.expiry}</label>
				<Input id="{id}-exp" type="date" bind:value={line.expiry} />
			</div>
		</div>
	{/if}

	{#each lineErrors as [k, v] (k)}
		<p class="mt-1.5 text-xs text-destructive">{v}</p>
	{/each}
</li>
