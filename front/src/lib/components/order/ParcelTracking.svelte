<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Order } from '@sa-ecommerce/api';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Truck from '@lucide/svelte/icons/truck';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { formatShortDateTime } from '#lib/format.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import CopyButton from './CopyButton.svelte';
	import ShipmentEvents from './ShipmentEvents.svelte';

	interface Props {
		order: Order;
		courier: string;
		/** The step above already says where the parcel is. */
		told: boolean;
		/** Where the driver is now. */
		map?: Snippet;
	}

	let { order, courier, told, map }: Props = $props();
	let open = $state(false);

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());
	const events = $derived(order.shipment?.events ?? []);
	const live = $derived(order.status === 'SHIPPED');
	/** Setting out for this door is old news once the driver goes elsewhere first. */
	const stale = $derived(
		!!order.driver && !order.driver.heading && events[0]?.status === 'out_for_delivery'
	);
	const latest = $derived(told || stale ? undefined : events[0]);
</script>

<!-- Where the parcel is now; the whole journey is in the dialog. -->
<div
	class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 sm:pl-4"
>
	<div class="min-w-0">
		{#if live && latest}
			<p class="font-semibold">{m.shipmentSteps[latest.status]}</p>
			<p class="wrap-break-word text-muted-foreground">
				{[latest.location, formatShortDateTime(latest.at, locale)].filter(Boolean).join(' · ')}
			</p>
		{:else}
			<p class="font-semibold">{m.shipmentTitle}</p>
		{/if}
	</div>
	<Button
		type="button"
		variant="outline"
		class="w-full bg-card sm:w-auto"
		onclick={() => (open = true)}
	>
		<MapPin aria-hidden="true" />{m.trackParcel}
	</Button>
</div>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[85dvh] sm:max-w-lg {map && !order.shipment?.tracking_no
			? 'grid-rows-[auto_minmax(0,1fr)]'
			: 'grid-rows-[auto_auto_minmax(0,1fr)]'}"
		closeLabel={t().addresses.close}
	>
		<Dialog.Header>
			<Dialog.Title class="text-lg font-semibold">{m.shipmentTitle}</Dialog.Title>
			<Dialog.Description class="flex items-center gap-2">
				<Truck class="size-4 shrink-0" aria-hidden="true" />{courier}
			</Dialog.Description>
		</Dialog.Header>
		{#if order.shipment?.tracking_no}
			<div
				class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 p-3 pl-4"
			>
				<div class="min-w-0">
					<p class="text-muted-foreground">{m.trackingNo}</p>
					<p class="font-mono font-semibold break-all">{order.shipment.tracking_no}</p>
				</div>
				<CopyButton value={order.shipment.tracking_no} label={m.copy} />
			</div>
		{:else if !map}
			<p class="text-muted-foreground">{m.storeCourierNoTracking}</p>
		{/if}
		<div class="-mx-2 space-y-5 overflow-y-auto px-2 py-1">
			{@render map?.()}
			<ShipmentEvents {events} {live} arrivedAt={order.delivered_at} />
		</div>
	</Dialog.Content>
</Dialog.Root>
