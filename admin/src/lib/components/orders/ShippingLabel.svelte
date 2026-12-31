<script lang="ts">
	import type { AdminOrder, ShippingSettings, StoreProfile } from '@sa-ecommerce/api';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { addressLine, itemCount } from '#lib/orders.js';
	import Barcode from './Barcode.svelte';

	interface Props {
		order: AdminOrder;
		store: StoreProfile;
		origin: ShippingSettings['origin'];
	}

	let { order, store, origin }: Props = $props();

	const m = $derived(t());
	const mp = $derived(m.printing);
	const tracking = $derived(
		order.shipment?.tracking_no ||
			(order.courier && ['booked', 'picked_up'].includes(order.courier.status)
				? order.courier.tracking_no
				: '')
	);
	/** As many as fit under everything else on the label. */
	const LINES = $derived(Number(order.cod_due) > 0 ? 3 : 4);
	const shown = $derived(order.items.slice(0, LINES));
	const rest = $derived(order.items.length - shown.length);
	const to = $derived(order.address);
</script>

<!-- Black on white in any theme: thermal printers know nothing else. -->
<article
	class="mx-auto flex h-[150mm] w-[100mm] flex-col overflow-hidden border border-black bg-white text-[3.2mm] leading-snug text-black print:m-0 print:border-0"
>
	<header
		class="flex items-center justify-between gap-2 border-b-2 border-black px-[4mm] py-[2.5mm]"
	>
		<p class="min-w-0 truncate text-[4.5mm] font-bold">{store.name}</p>
		<div class="shrink-0 text-right">
			<p class="text-[4mm] font-bold">{order.courier_name}</p>
			<p>{order.service_name}</p>
		</div>
	</header>

	<div class="border-b-2 border-black px-[2mm] pt-[2.5mm] pb-[1.5mm] text-center">
		<Barcode value={tracking || order.order_no} class="h-[17mm] w-full" />
		<p class="mt-[1mm] font-mono text-[4mm] font-bold break-all">
			{tracking || order.order_no}
		</p>
		<p>{tracking ? `${mp.orderNo}: ${order.order_no}` : mp.noTracking}</p>
	</div>

	{#if Number(order.cod_due) > 0}
		<p
			class="flex items-baseline justify-between border-b-2 border-black px-[4mm] py-[1.5mm] text-[4.6mm] font-bold"
		>
			<span>COD</span><span>{formatRupiah(order.cod_due)}</span>
		</p>
	{/if}

	{#if to}
		<section class="border-b border-black px-[4mm] py-[2.5mm]">
			<h2 class="text-[2.8mm]">{mp.to}</h2>
			<p class="text-[4.6mm] font-bold wrap-break-word">{to.recipient_name}</p>
			<p class="text-[3.8mm] font-bold">{to.phone}</p>
			<p class="mt-[0.5mm] text-[3.5mm] wrap-break-word">{addressLine(to)}</p>
			{#if to.note}<p class="mt-[0.5mm] line-clamp-2 italic">{mp.note}: {to.note}</p>{/if}
		</section>
	{/if}

	<section class="border-b border-black px-[4mm] py-[2mm]">
		<h2 class="text-[2.8mm]">{mp.from}</h2>
		<p class="font-bold">
			{origin.contact_name || store.name} · {origin.phone || store.phone}
		</p>
		<p class="line-clamp-2">
			{origin.address_line ? addressLine(origin) : store.address}
		</p>
	</section>

	<section class="min-h-0 flex-1 px-[4mm] py-[2mm]">
		<div class="flex justify-between gap-2 font-bold">
			<h2>{mp.contents} ({itemCount(order)})</h2>
			<p>{mp.weight}: {(order.total_weight_gram / 1000).toLocaleString('id-ID')} kg</p>
		</div>
		<ul class="mt-[1mm]">
			{#each shown as it (it.variant_id)}
				<li class="flex gap-2">
					<span class="min-w-0 flex-1 truncate">
						{it.product_name}{it.variant_label ? ` (${it.variant_label})` : ''}
					</span>
					<span class="font-bold">×{it.quantity}</span>
				</li>
			{/each}
		</ul>
		{#if rest > 0}<p>{mp.more(rest)}</p>{/if}
		{#if order.note}<p class="mt-[1mm] line-clamp-2 italic">{mp.note}: {order.note}</p>{/if}
	</section>
</article>
