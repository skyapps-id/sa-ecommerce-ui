<script lang="ts">
	import type { OrderStatus } from '@sa-ecommerce/api';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	let { status, class: className }: { status: OrderStatus; class?: string } = $props();

	// Waiting on the shopper stands out; closed orders step back.
	const tone: Record<OrderStatus, string> = {
		PENDING_PAYMENT: 'bg-promo/10 text-promo',
		PAID: 'bg-primary/10 text-primary',
		CONFIRMED: 'bg-primary/10 text-primary',
		PROCESSING: 'bg-primary/10 text-primary',
		SHIPPED: 'bg-primary/10 text-primary',
		DELIVERED: 'bg-primary/10 text-primary',
		COMPLETED: 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-400',
		EXPIRED: 'bg-muted text-muted-foreground',
		CANCELLED: 'bg-muted text-muted-foreground'
	};
</script>

<span
	class={cn(
		'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
		tone[status],
		className
	)}
>
	{t().orders.status[status]}
</span>
