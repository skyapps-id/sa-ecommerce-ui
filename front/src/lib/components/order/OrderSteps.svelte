<script lang="ts">
	import type { Order } from '@sa-ecommerce/api';
	import { t } from '#lib/i18n/page.js';
	import { orderJourney } from '#lib/order.js';
	import { cn } from '#lib/utils.js';
	import OrderStatusIcon from './OrderStatusIcon.svelte';

	/** Every step of an order that is still going, on a tinted card. */
	let { order, class: className }: { order: Order; class?: string } = $props();

	const m = $derived(t().orders);
	const pending = $derived(order.status === 'PENDING_PAYMENT');
	const journey = $derived(orderJourney(order));
</script>

<ol class={cn('flex', className)} aria-label={m.progress}>
	{#each journey as step, i (step.status)}
		<li
			class="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
			aria-current={step.state === 'current' ? 'step' : undefined}
		>
			{#if i > 0}
				<span
					class={cn(
						'absolute top-5 right-1/2 h-0.5 w-full -translate-y-1/2 sm:top-6',
						step.state === 'next' ? 'bg-foreground/15' : pending ? 'bg-promo' : 'bg-primary'
					)}
					aria-hidden="true"
				></span>
			{/if}
			<span
				class={cn(
					'relative z-10 grid size-10 place-items-center rounded-xl sm:size-12 sm:rounded-2xl',
					step.state === 'next'
						? 'bg-card text-muted-foreground'
						: pending
							? 'bg-promo text-white'
							: 'bg-primary text-primary-foreground',
					step.state === 'current' && (pending ? 'ring-4 ring-promo/25' : 'ring-4 ring-primary/25')
				)}
				aria-hidden="true"
			>
				<OrderStatusIcon status={step.status} pickup={order.is_pickup} class="size-5 sm:size-6" />
			</span>
			<span
				class={cn(
					'text-xs leading-tight sm:text-sm',
					step.state === 'current' && 'font-semibold',
					step.state === 'next' && 'text-muted-foreground'
				)}
			>
				{order.is_pickup && (step.status === 'PROCESSING' || step.status === 'DELIVERED')
					? m.pickupSteps[step.status]
					: m.steps[step.status as keyof typeof m.steps]}
				<span class="sr-only">({step.state === 'next' ? m.stepNext : m.stepDone})</span>
			</span>
		</li>
	{/each}
</ol>
