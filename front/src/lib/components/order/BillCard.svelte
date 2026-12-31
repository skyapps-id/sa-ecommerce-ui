<script lang="ts">
	import type { OrderBill } from '@sa-ecommerce/api';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import OrderStatusBadge from './OrderStatusBadge.svelte';
	import { formatRupiah } from '#lib/format.js';
	import { href, t } from '#lib/i18n/page.js';

	interface Props {
		bill: OrderBill;
		guest: boolean;
	}

	let { bill, guest }: Props = $props();

	const m = $derived(t().orders.bill);
	const base = $derived(guest ? '/orders' : '/account/orders');
</script>

<!-- The other parcels of the same checkout, each an order of its own. -->
<section class="rounded-2xl border bg-card p-5" aria-labelledby="sec-bill">
	<h2 id="sec-bill" class="text-lg font-semibold">{m.title}</h2>
	<p class="mt-1 text-sm text-muted-foreground">{m.text}</p>
	<ul class="mt-3 divide-y">
		{#each bill.orders as o (o.order_no)}
			<li class="group relative flex items-center gap-3 py-3 text-sm last:pb-0">
				<div class="min-w-0 flex-1 space-y-1">
					<a
						href={href(`${base}/${o.order_no}`)}
						class="font-semibold group-hover:text-primary after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
					>
						{o.order_no}
					</a>
					<p class="text-muted-foreground tabular-nums">
						{[o.place, formatRupiah(o.total)].filter(Boolean).join(' · ')}
					</p>
					<OrderStatusBadge status={o.status} />
				</div>
				<ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
			</li>
		{/each}
	</ul>
</section>
