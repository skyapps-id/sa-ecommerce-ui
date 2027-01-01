<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import type { StoreSaleLine } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { normalPrice, roughAmount, SALE_GRID, type SaleLineDraft } from '#lib/storesales.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { formatQty, nativeSelect } from '#lib/stock.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		line: SaleLineDraft;
		index: number;
		/** The server's pricing of this line, when the form could be priced. */
		priced?: StoreSaleLine;
		/** All lines of this item together ask more than there is. */
		short: boolean;
		errors: Record<string, string>;
		onremove: () => void;
		/** Enter in the quantity: on to the next item. */
		ondone?: () => void;
	}

	let { line = $bindable(), index, priced, short, errors, onremove, ondone }: Props = $props();

	const ms = $derived(t().storeSales);
	const unit = $derived(line.units.find((u) => u.id === line.unitId));
	const baseCode = $derived(line.units[0]?.code ?? '');
	const id = $derived(`sl-${line.key}`);
	const err = (field: string) => errors[`lines[${index}].${field}`];
	const lineErrors = $derived(
		Object.entries(errors).filter(([k]) => k.startsWith(`lines[${index}]`))
	);
	// Labels show on phones, where each line is a small card; on wider screens
	// the column header above the list names them.
	const label = 'text-xs font-medium text-muted-foreground md:sr-only';
	const field = 'font-mono';
	const normal = $derived(normalPrice(line));
	const stock = $derived(
		line.available === null ? '' : `${formatQty(line.available, locale.current)} ${baseCode}`
	);

	// Until somebody types a price, it is the product's in the chosen unit.
	function unitChanged() {
		if (line.priceAuto && normal) line.price = normal;
	}
</script>

<li class="border-b px-3 py-2.5 last:border-b-0">
	<div class={cn('grid grid-cols-2 gap-2', SALE_GRID)}>
		<div class="col-span-2 flex min-w-0 items-start justify-between gap-2 md:col-span-1">
			<div class="min-w-0">
				<p class="truncate font-medium" title={line.label}>{line.label}</p>
				<p class="truncate font-mono text-xs text-muted-foreground">
					{line.sku}{unit && unit.factor !== '1'
						? ` · 1 ${unit.code} = ${formatQty(unit.factor, locale.current)} ${baseCode}`
						: ''}
				</p>
				{#if stock}
					<p class={cn('text-xs', short ? 'text-destructive' : 'text-muted-foreground')}>
						{short ? ms.notEnough(stock) : ms.available(stock)}
					</p>
				{/if}
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				class="text-muted-foreground md:hidden"
				aria-label={ms.removeLine(line.label)}
				onclick={onremove}
			>
				<XIcon aria-hidden="true" />
			</Button>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-qty" class={label}>{ms.qty}</label>
			<Input
				id="{id}-qty"
				inputmode="decimal"
				bind:value={line.qty}
				class={cn(field, 'text-right')}
				aria-invalid={!!err('qty') || short}
				onkeydown={(e) => {
					if (e.key !== 'Enter') return;
					e.preventDefault();
					ondone?.();
				}}
			/>
		</div>
		<div class="space-y-1 md:space-y-0">
			<label for="{id}-unit" class={label}>{ms.unit}</label>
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
			<label for="{id}-price" class={label}>{ms.price}</label>
			<Input
				id="{id}-price"
				inputmode="decimal"
				bind:value={line.price}
				oninput={() => (line.priceAuto = false)}
				class={cn(field, 'text-right')}
				aria-invalid={!!err('unit_price')}
			/>
			{#if normal && Number(normal) !== Number(moneyInput(line.price))}
				<button
					type="button"
					class="block w-full truncate text-right text-[11px] text-muted-foreground hover:text-foreground md:mt-1"
					title={ms.useNormalPrice}
					onclick={() => {
						line.price = normal;
						line.priceAuto = true;
					}}
				>
					{ms.normalPrice(formatRupiah(normal))}
				</button>
			{/if}
		</div>
		<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
			<label for="{id}-disc" class={label}>{ms.lineDiscount}</label>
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
					aria-label="{ms.lineDiscount} Rp/%"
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
			<span class="text-xs text-muted-foreground md:hidden">{ms.amount}</span>
			<span class="font-medium tabular-nums">
				{formatRupiah(priced?.net_amount ?? String(roughAmount(line)))}
			</span>
		</div>
		<div class="hidden md:block md:pt-0.5">
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				class="text-muted-foreground"
				aria-label={ms.removeLine(line.label)}
				onclick={onremove}
			>
				<XIcon aria-hidden="true" />
			</Button>
		</div>
	</div>

	{#each lineErrors as [k, v] (k)}
		<p class="mt-1.5 text-xs text-destructive">{v}</p>
	{/each}
</li>
