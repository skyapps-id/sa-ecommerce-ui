<script lang="ts">
	import type { Order, OrderDriver, OrderDriverStatus } from '@sa-ecommerce/api';
	import Bike from '@lucide/svelte/icons/bike';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Phone from '@lucide/svelte/icons/phone';
	import Truck from '@lucide/svelte/icons/truck';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { formatShortDateTime } from '#lib/format.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import DriverMap from './DriverMap.svelte';

	/** Who brings the order, and where they are while they head here. */
	let { order, driver: known }: { order: Order; driver: OrderDriver } = $props();

	const m = $derived(t().orders.driver);
	/** How often to ask; the driver's phone reports about as often. */
	const EVERY = 15_000;

	let latest = $state<OrderDriverStatus | null>(null);
	const driver = $derived(latest?.driver ?? known);
	const position = $derived(latest?.position ?? null);
	const home = $derived.by((): [number, number] | null => {
		const a = order.address;
		return a?.latitude != null && a.longitude != null ? [a.longitude, a.latitude] : null;
	});
	const failed = $derived(order.shipment?.events[0]?.status === 'delivery_failed');
	let open = $state(false);

	const orderNo = $derived(order.order_no);
	$effect(() => {
		const url = `/api/orders/${encodeURIComponent(orderNo)}/driver`;
		// A change of the order (heading here, or on to another stop) asks at once.
		void known.heading;
		let gone = false;
		async function look() {
			if (document.visibilityState !== 'visible') return;
			try {
				const r = await fetch(url);
				if (r.ok && !gone) latest = (await r.json()) as OrderDriverStatus;
			} catch {
				// Offline: the next look tries again.
			}
		}
		void look();
		const timer = setInterval(look, EVERY);
		document.addEventListener('visibilitychange', look);
		return () => {
			gone = true;
			clearInterval(timer);
			document.removeEventListener('visibilitychange', look);
		};
	});
</script>

<div class="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 text-sm">
	<div class="flex items-center gap-3">
		<span
			class="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary"
			aria-hidden="true"
		>
			{#if driver.vehicle === 'motorcycle'}<Bike class="size-5" />{:else}<Truck
					class="size-5"
				/>{/if}
		</span>
		<div class="min-w-0 flex-1">
			<p class="text-base font-semibold wrap-break-word">{driver.name}</p>
			<p class="text-muted-foreground">
				{[m.vehicles[driver.vehicle], driver.plate_no].filter(Boolean).join(' · ')}
			</p>
		</div>
		<Button
			href="tel:{driver.phone.replace(/[^\d+]/g, '')}"
			variant="outline"
			size="icon"
			class="size-11 shrink-0"
			aria-label={m.call(driver.name)}
		>
			<Phone aria-hidden="true" />
		</Button>
	</div>
	<!-- After a failed try the order's own status says so. -->
	<p aria-live="polite" class="empty:hidden">
		{driver.heading ? m.heading : failed ? '' : m.otherStops}
	</p>
	{#if driver.heading && position}
		<Button type="button" class="w-full" onclick={() => (open = true)}>
			<MapPin aria-hidden="true" />{m.seeMap}
		</Button>
	{:else if driver.heading}
		<p class="text-muted-foreground">{m.noPosition}</p>
	{/if}
</div>

<Dialog.Root bind:open>
	<Dialog.Content class="gap-4 sm:max-w-2xl" closeLabel={t().addresses.close}>
		<Dialog.Header>
			<Dialog.Title class="text-lg font-semibold">{m.map}</Dialog.Title>
			<Dialog.Description>
				{position && driver.heading
					? m.seenAt(driver.name, formatShortDateTime(position.updated_at, currentLocale()))
					: m.noPosition}
			</Dialog.Description>
		</Dialog.Header>
		{#if position}<DriverMap {position} {home} />{/if}
	</Dialog.Content>
</Dialog.Root>
