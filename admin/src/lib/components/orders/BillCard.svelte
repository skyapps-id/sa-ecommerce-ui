<script lang="ts">
	import type { OrderBill } from '@sa-ecommerce/api';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { statusVariant } from '#lib/orders.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	let { bill, cod }: { bill: OrderBill; cod: boolean } = $props();
	const m = $derived(t());
	const mb = $derived(m.branches);
</script>

<!-- The other orders of the same checkout; one of another branch may not open for this user. -->
<Card.Root>
	<Card.Header>
		<Card.Title>{mb.bill}</Card.Title>
		<Card.Description>{mb.billHelp}</Card.Description>
	</Card.Header>
	<Card.Content class="text-sm">
		<ul class="space-y-3">
			{#each bill.orders as o (o.order_no)}
				<li class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<a href="/orders/{o.order_no}" class="font-mono font-medium hover:underline">
							{o.order_no}
						</a>
						<p class="text-muted-foreground tabular-nums">
							{[o.place, formatRupiah(o.total)].filter(Boolean).join(' · ')}
						</p>
					</div>
					<Badge variant={statusVariant(o.status)}>{m.orders.status[o.status]}</Badge>
				</li>
			{/each}
		</ul>
		{#if !cod}
			<p class="mt-3 flex justify-between gap-4 border-t pt-3 font-semibold">
				<span>{mb.billTotal}</span>
				<span class="tabular-nums">{formatRupiah(bill.total)}</span>
			</p>
		{/if}
	</Card.Content>
</Card.Root>
