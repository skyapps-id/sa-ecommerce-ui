<script lang="ts">
	import type { OrderStatus } from '@sa-ecommerce/api';
	import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
	import House from '@lucide/svelte/icons/house';
	import PackageIcon from '@lucide/svelte/icons/package';
	import ReceiptText from '@lucide/svelte/icons/receipt-text';
	import Store from '@lucide/svelte/icons/store';
	import Truck from '@lucide/svelte/icons/truck';
	import Wallet from '@lucide/svelte/icons/wallet';
	import X from '@lucide/svelte/icons/x';

	interface Props {
		status: OrderStatus;
		/** Collected at the store instead of delivered. */
		pickup: boolean;
		class?: string;
	}

	let { status, pickup, class: className }: Props = $props();
</script>

{#if status === 'PENDING_PAYMENT' || status === 'CONFIRMED'}<ReceiptText class={className} />
{:else if status === 'PAID'}<Wallet class={className} />
{:else if status === 'PROCESSING'}<PackageIcon class={className} />
{:else if status === 'SHIPPED'}<Truck class={className} />
{:else if status === 'DELIVERED'}
	{#if pickup}<Store class={className} />{:else}<House class={className} />{/if}
{:else if status === 'COMPLETED'}<CircleCheckBig class={className} />
{:else}<X class={className} />{/if}
