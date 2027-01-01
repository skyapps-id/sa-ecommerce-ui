<script lang="ts">
	import type { StoreSale } from '@sa-ecommerce/api';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { isOwing } from '#lib/storesales.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	let { sale }: { sale: StoreSale } = $props();
	const ms = $derived(t().storeSales);
	const paid = $derived(sale.payments.reduce((sum, p) => sum + Number(p.amount), 0));
	const returned = $derived(Number(sale.returned_amount));
</script>

<dl class="space-y-1.5 text-sm">
	{#if Number(sale.discount_amount)}
		{@render line(ms.subtotal, formatRupiah(sale.goods_amount))}
		{@render line(ms.discountTotal, `−${formatRupiah(sale.discount_amount)}`)}
	{/if}
	<div class="flex justify-between gap-2 border-t pt-2 text-base font-semibold first:border-t-0">
		<dt>{ms.total}</dt>
		<dd class="tabular-nums">{formatRupiah(sale.total_amount)}</dd>
	</div>
	{#if sale.status === 'posted' && sale.received_amount}
		{@render line(ms.received, formatRupiah(sale.received_amount))}
		{@render line(ms.change, formatRupiah(sale.change_amount))}
	{/if}
	{#if sale.status === 'posted' && sale.payment_method === 'credit'}
		{#if Number(sale.down_amount)}{@render line(ms.down, formatRupiah(sale.down_amount))}{/if}
		{#if paid}{@render line(ms.paidLater, formatRupiah(String(paid)))}{/if}
	{/if}
	{#if returned}
		{@render line(ms.returned, `−${formatRupiah(sale.returned_amount)}`)}
		<div class="flex justify-between gap-2 font-medium">
			<dt>{ms.afterReturns}</dt>
			<dd class="tabular-nums">{formatRupiah(String(Number(sale.total_amount) - returned))}</dd>
		</div>
	{/if}
	{#if sale.status === 'posted' && sale.payment_method === 'credit'}
		<div
			class={cn(
				'flex justify-between gap-2 border-t pt-2 font-semibold',
				isOwing(sale) && 'text-warning-text'
			)}
		>
			<dt>{ms.owed}</dt>
			<dd class="tabular-nums">{formatRupiah(sale.owed_amount)}</dd>
		</div>
	{/if}
</dl>

{#snippet line(label: string, value: string)}
	<div class="flex justify-between gap-2">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="tabular-nums">{value}</dd>
	</div>
{/snippet}
