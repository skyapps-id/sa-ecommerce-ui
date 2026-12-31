<script lang="ts">
	import MapPinPlusIcon from '@lucide/svelte/icons/map-pin-plus';
	import PackageCheckIcon from '@lucide/svelte/icons/package-check';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import ArriveDialog from '@sa-ecommerce/ui/components/delivery/ArriveDialog.svelte';
	import FailDialog from '@sa-ecommerce/ui/components/delivery/FailDialog.svelte';
	import PinDialog from '@sa-ecommerce/ui/components/delivery/PinDialog.svelte';
	import { distanceText, minutesOf } from '@sa-ecommerce/ui/delivery.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { own } from '#lib/i18n/locale.svelte.js';
	import Dock from './Dock.svelte';
	import HeadButton from './HeadButton.svelte';
	import StopContact from './StopContact.svelte';
	import StopItems from './StopItems.svelte';

	interface Props {
		trip: Trip;
		stop: TripStop;
		/** From the driver, or from the store while the driver's place is not known. */
		leg?: { distance: number; duration: number };
		fromStore?: boolean;
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	/** The stop of now: how far, to whom, how to reach them and what to collect. */
	let { trip, stop, leg, fromStore = false, onDone, onStale }: Props = $props();
	const m = $derived(own());
	const md = $derived(t().delivery);
	const mv = $derived(md.drive);
	const o = $derived(stop.order);
	const a = $derived(o.address);
	const heading = $derived(stop.status === 'heading');
	const due = $derived(Number(o.cod_due) > 0);
	const there = $derived(!!leg && !fromStore && leg.distance <= 50);

	let arriveOpen = $state(false);
	let failOpen = $state(false);
	let pinOpen = $state(false);
</script>

<article class="space-y-4 rounded-2xl border bg-card p-4 shadow-sm" aria-labelledby="next-name">
	<div aria-live="polite">
		{#if leg}
			<p
				class="text-title font-bold tracking-tight tabular-nums {there ? 'text-success-text' : ''}"
			>
				{there ? mv.atDoor : m.way.minutes(minutesOf(leg.duration))}
			</p>
			{#if !there}
				<p class="mt-1 text-note text-muted-foreground tabular-nums">
					{(fromStore ? m.way.fromStore : m.way.fromYou)(
						distanceText(leg.distance, locale.current)
					)}
				</p>
			{/if}
		{:else}
			<p class="text-base font-semibold">{mv.nextStop}</p>
		{/if}
	</div>

	<div class="flex gap-3 border-t pt-4">
		<span
			class="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-note font-bold text-primary-foreground tabular-nums"
			aria-hidden="true"
		>
			{stop.seq}
		</span>
		<div class="min-w-0 flex-1">
			<h2 id="next-name" class="text-base font-bold wrap-break-word">
				{a?.recipient_name ?? o.contact_name}
			</h2>
			{#if a}
				<p class="mt-0.5 text-base wrap-break-word">
					{a.address_line}, {a.village}, {a.district}, {a.city}
				</p>
			{/if}
			{#each [a?.note, o.note].filter(Boolean) as n, i (i)}
				<p class="mt-1 text-note wrap-break-word text-muted-foreground">“{n}”</p>
			{/each}
		</div>
	</div>

	{#if a && a.latitude == null}
		<Button variant="outline" class="h-12 w-full" onclick={() => (pinOpen = true)}>
			<MapPinPlusIcon aria-hidden="true" />{md.pin.add}
		</Button>
	{/if}

	<StopContact {stop} />

	<div
		class="flex items-center justify-between gap-3 rounded-xl px-4 py-3 {due
			? 'bg-warning/10 text-warning-text'
			: 'bg-success/10 text-success-text'}"
	>
		<span class="text-base font-medium">{due ? mv.collect : mv.paid}</span>
		<span class="text-base font-bold tabular-nums">
			{formatRupiah(due ? o.cod_due : o.total)}
		</span>
	</div>

	<div class="border-t pt-4">
		<p class="mb-2 text-note text-muted-foreground">
			<span class="font-mono">{o.order_no}</span>
		</p>
		<StopItems {stop} />
	</div>

	{#if heading}
		<!-- Seldom needed and hard to take back: away from the thumb, and red. -->
		<Button variant="destructive" class="h-12 w-full" onclick={() => (failOpen = true)}>
			{mv.failed}
		</Button>
	{/if}
</article>

<Dock>
	{#if heading}
		<Button class="h-12 w-full" onclick={() => (arriveOpen = true)}>
			<PackageCheckIcon aria-hidden="true" />{mv.arrived}
		</Button>
	{:else}
		<HeadButton {trip} {stop} variant="default" {onDone} {onStale} />
	{/if}
</Dock>

<ArriveDialog bind:open={arriveOpen} tripId={trip.id} {stop} {onDone} {onStale} />
<FailDialog bind:open={failOpen} tripId={trip.id} {stop} {onDone} {onStale} />
<PinDialog bind:open={pinOpen} {trip} {stop} {onDone} />
