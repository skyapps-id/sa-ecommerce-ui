<script lang="ts">
	import { addMoney, promotionLine, type AdminOrder, type StoreProfile } from '@sa-ecommerce/api';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { addressLine } from '#lib/orders.js';

	interface Props {
		order: AdminOrder;
		store: StoreProfile;
	}

	let { order, store }: Props = $props();

	const m = $derived(t());
	const mo = $derived(m.orders);
	const mp = $derived(m.printing);
	const cancelled = $derived(order.status === 'CANCELLED');
	const method = $derived(
		order.payment?.method ? (mo.methods[order.payment.method] ?? order.payment.method) : ''
	);
	/** Before promotions: what each took off has its own line. */
	const shipping = $derived(
		order.promotions.reduce((sum, p) => addMoney(sum, p.shipping_discount), order.shipping_cost)
	);
</script>

<!-- Paper is white in any theme. -->
<article
	class="mx-auto max-w-3xl rounded-xl border bg-white p-5 text-sm text-neutral-900 sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0"
>
	<header class="flex flex-wrap items-start justify-between gap-6 border-b border-neutral-300 pb-6">
		<div class="max-w-xs min-w-0">
			{#if store.logo_url}
				<img src={store.logo_url} alt={store.name} class="h-10 w-auto max-w-48 object-contain" />
			{/if}
			{#if store.show_name || !store.logo_url}
				<p class="text-xl font-semibold">{store.name}</p>
			{/if}
			{#if store.address}
				<p class="mt-1 whitespace-pre-line text-neutral-600">{store.address}</p>
			{/if}
			{#each [store.phone, store.email].filter(Boolean) as line (line)}
				<p class="text-neutral-600">{line}</p>
			{/each}
		</div>
		<div class="sm:text-right">
			<h2 class="text-2xl font-semibold">{mp.invoiceTitle}</h2>
			<p class="mt-1 font-semibold tabular-nums">{order.invoice?.number}</p>
			<p
				class="mt-2 inline-block rounded-md border px-2 py-0.5 font-semibold {cancelled
					? 'border-red-700 text-red-700'
					: 'border-emerald-700 text-emerald-700'}"
			>
				{cancelled ? mp.cancelled : mp.paid}
			</p>
		</div>
	</header>

	<div class="grid gap-6 border-b border-neutral-300 py-6 sm:grid-cols-3 print:grid-cols-3">
		<div class="min-w-0">
			<h3 class="font-semibold">{mp.billTo}</h3>
			<p class="mt-1">{order.contact_name}</p>
			<p class="break-all text-neutral-600">{order.email}</p>
			<p class="text-neutral-600">{order.phone}</p>
		</div>
		<div class="min-w-0">
			<h3 class="font-semibold">{order.is_pickup ? mp.pickup : mp.shipTo}</h3>
			{#if order.address}
				<p class="mt-1">{order.address.recipient_name}</p>
				<p class="text-neutral-600">{addressLine(order.address)}</p>
			{:else if order.pickup}
				<p class="mt-1">{order.pickup.name}</p>
				<p class="text-neutral-600">{order.pickup.address}</p>
			{/if}
		</div>
		<dl class="space-y-1">
			{@render fact(mp.date, formatDateTime(order.invoice?.issued_at, locale.current))}
			{@render fact(mp.orderNo, order.order_no)}
			{#if method}{@render fact(mp.method, method)}{/if}
		</dl>
	</div>

	<table class="mt-6 w-full">
		<thead>
			<tr class="border-b border-neutral-300 text-left">
				<th scope="col" class="pb-2 font-semibold">{mp.product}</th>
				<th scope="col" class="pb-2 pl-4 text-right font-semibold">{mp.qty}</th>
				<th scope="col" class="pb-2 pl-4 text-right font-semibold">{mp.price}</th>
				<th scope="col" class="pb-2 pl-4 text-right font-semibold">{mp.lineTotal}</th>
			</tr>
		</thead>
		<tbody class="divide-y divide-neutral-200">
			{#each order.items as item (item.variant_id)}
				<tr class="break-inside-avoid align-top tabular-nums">
					<td class="py-3">
						<p class="font-medium">{item.product_name}</p>
						<p class="text-neutral-600">
							{[item.variant_label, item.sku].filter(Boolean).join(' · ')}
						</p>
					</td>
					<td class="py-3 pl-4 text-right">{item.quantity}</td>
					<td class="py-3 pl-4 text-right whitespace-nowrap">{formatRupiah(item.price)}</td>
					<td class="py-3 pl-4 text-right whitespace-nowrap">{formatRupiah(item.line_total)}</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<dl class="mt-2 ml-auto max-w-xs break-inside-avoid space-y-2 border-t border-neutral-300 pt-4">
		{@render sum(mo.subtotal, formatRupiah(order.subtotal))}
		{@render sum(mo.shippingCost, formatRupiah(shipping))}
		{#each order.promotions as p (p.promotion_id + p.code)}
			{@render sum(
				promotionLine(p, locale.current).label,
				`-${formatRupiah(addMoney(p.discount, p.shipping_discount))}`,
				promotionLine(p, locale.current).detail
			)}
		{:else}
			{#if Number(order.discount) > 0}
				{@render sum(mo.discount, `-${formatRupiah(order.discount)}`)}
			{/if}
		{/each}
		<div class="flex items-baseline justify-between gap-4 border-t border-neutral-300 pt-3">
			<dt class="font-semibold">{mo.grandTotal}</dt>
			<dd class="text-xl font-semibold tabular-nums">{formatRupiah(order.total)}</dd>
		</div>
	</dl>
</article>

{#snippet fact(label: string, value: string)}
	<div>
		<dt class="text-neutral-600">{label}</dt>
		<dd class="font-medium">{value}</dd>
	</div>
{/snippet}

{#snippet sum(label: string, value: string, detail = '')}
	<div class="flex justify-between gap-4">
		<dt class="min-w-0 text-neutral-600">
			{label}{#if detail}<span class="block text-xs">{detail}</span>{/if}
		</dt>
		<dd class="whitespace-nowrap tabular-nums">{value}</dd>
	</div>
{/snippet}
