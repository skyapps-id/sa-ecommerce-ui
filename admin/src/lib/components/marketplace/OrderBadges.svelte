<script lang="ts">
	import type { MarketplaceOrderSummary } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { marketBadge } from '#lib/marketplace.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	let { order }: { order: Pick<MarketplaceOrderSummary, 'status' | 'is_cod'> } = $props();
	const mo = $derived(t().marketplace.orders);
</script>

<Badge variant={marketBadge[order.status]}>{mo.status[order.status]}</Badge>
{#if order.is_cod}<Badge variant="outline">{mo.cod}</Badge>{/if}
