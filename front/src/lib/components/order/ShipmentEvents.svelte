<script lang="ts">
	import type { ShipmentEvent } from '@sa-ecommerce/api';
	import { formatShortDateTime } from '#lib/format.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		/** Newest first. */
		events: ShipmentEvent[];
		/** The parcel is still on its way: the newest step is where it is now. */
		live: boolean;
		/** When the parcel arrived. */
		arrivedAt?: string | null;
	}

	let { events, live, arrivedAt }: Props = $props();

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());
</script>

<ol aria-label={m.shipmentTitle}>
	{#if arrivedAt}
		<li class="relative flex gap-3 pb-4">
			<span class="absolute top-4 -bottom-1.5 left-1 w-px bg-border" aria-hidden="true"></span>
			<span
				class="relative mt-1.5 size-2.25 shrink-0 rounded-full bg-primary ring-4 ring-primary/15"
				aria-hidden="true"
			></span>
			<div class="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
				<p class="font-semibold">{m.shipmentArrived}</p>
				<time datetime={arrivedAt} class="text-muted-foreground tabular-nums">
					{formatShortDateTime(arrivedAt, locale)}
				</time>
			</div>
		</li>
	{/if}
	{#each events as e, i (e.status + e.at + e.location)}
		<li class="relative flex gap-3 pb-4 last:pb-0">
			{#if i < events.length - 1}
				<span class="absolute top-4 -bottom-1.5 left-1 w-px bg-border" aria-hidden="true"></span>
			{/if}
			<span
				class={cn(
					'relative mt-1.5 size-2.25 shrink-0 rounded-full',
					live && i === 0
						? e.status === 'delivery_failed'
							? 'bg-promo ring-4 ring-promo/15'
							: 'bg-primary ring-4 ring-primary/15'
						: 'bg-muted-foreground/40'
				)}
				aria-hidden="true"
			></span>
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-baseline justify-between gap-x-4">
					<p class={live && i === 0 ? 'font-semibold' : ''}>{m.shipmentSteps[e.status]}</p>
					<time datetime={e.at} class="text-muted-foreground tabular-nums">
						{formatShortDateTime(e.at, locale)}
					</time>
				</div>
				{#if e.location}
					<p class="wrap-break-word text-muted-foreground">{e.location}</p>
				{/if}
				{#if e.note}
					<p class="wrap-break-word text-muted-foreground">{e.note}</p>
				{/if}
			</div>
		</li>
	{/each}
</ol>
