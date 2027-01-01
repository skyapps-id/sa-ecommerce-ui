<script lang="ts">
	import type { StoreSale } from '@sa-ecommerce/api';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	let { sale }: { sale: StoreSale } = $props();
	const ms = $derived(t().storeSales);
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
	{#if returned}
		{@render line(ms.returned, `−${formatRupiah(sale.returned_amount)}`)}
		<div class="flex justify-between gap-2 font-medium">
			<dt>{ms.afterReturns}</dt>
			<dd class="tabular-nums">{formatRupiah(String(Number(sale.total_amount) - returned))}</dd>
		</div>
	{/if}
</dl>

{#snippet line(label: string, value: string)}
	<div class="flex justify-between gap-2">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="tabular-nums">{value}</dd>
	</div>
{/snippet}
