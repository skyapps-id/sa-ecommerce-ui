<script lang="ts">
	import { slide } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import MapPinPlusIcon from '@lucide/svelte/icons/map-pin-plus';
	import XIcon from '@lucide/svelte/icons/x';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import PinDialog from '@sa-ecommerce/ui/components/delivery/PinDialog.svelte';
	import { distanceText, minutesOf } from '@sa-ecommerce/ui/delivery.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { own } from '#lib/i18n/locale.svelte.js';
	import HeadButton from './HeadButton.svelte';
	import StopContact from './StopContact.svelte';
	import StopItems from './StopItems.svelte';

	interface Props {
		trip: Trip;
		stop: TripStop;
		/** From the stop before it. */
		leg?: { distance: number; duration: number };
		/** Nothing follows: the line ends here. */
		last: boolean;
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	/** A stop on the line of the trip: short, and the rest on a tap. */
	let { trip, stop, leg, last, onDone, onStale }: Props = $props();
	const m = $derived(own());
	const md = $derived(t().delivery);
	const mv = $derived(md.drive);
	const o = $derived(stop.order);
	const a = $derived(o.address);
	const waiting = $derived(stop.status === 'pending' || stop.status === 'heading');
	const active = $derived(trip.status === 'assigned' || trip.status === 'on_road');
	const due = $derived(Number(o.cod_due) > 0);
	const noPin = $derived(active && waiting && !!a && a.latitude == null);
	let open = $state(false);
	let pinOpen = $state(false);
</script>

<li class="relative flex gap-3 px-4 {last ? '' : 'pb-1'}">
	{#if !last}
		<span class="absolute top-12 bottom-0 left-8 w-px -translate-x-px bg-border" aria-hidden="true"
		></span>
	{/if}
	<span
		class="mt-4 grid size-8 shrink-0 place-items-center rounded-full text-note font-bold tabular-nums {stop.status ===
		'delivered'
			? 'bg-success/10 text-success-text'
			: stop.status === 'failed'
				? 'bg-destructive/10 text-destructive'
				: 'bg-muted text-foreground'}"
		aria-hidden="true"
	>
		{#if stop.status === 'delivered'}<CheckIcon class="size-4" />
		{:else if stop.status === 'failed'}<XIcon class="size-4" />
		{:else}{stop.seq}{/if}
	</span>
	<div class="min-w-0 flex-1 py-3 {last ? '' : 'border-b'}">
		<button
			type="button"
			class="flex w-full cursor-pointer items-start gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
			aria-expanded={open}
			onclick={() => (open = !open)}
		>
			<span class="min-w-0 flex-1">
				<span class="flex items-baseline justify-between gap-3">
					<span class="min-w-0 truncate text-base font-semibold">
						{a?.recipient_name ?? o.contact_name}
					</span>
					{#if waiting}
						<span
							class="shrink-0 text-note font-semibold tabular-nums {due
								? 'text-warning-text'
								: 'text-success-text'}"
						>
							{due ? formatRupiah(o.cod_due) : mv.paid}
						</span>
					{/if}
				</span>
				{#if waiting}
					<span class="block truncate text-note text-muted-foreground">
						{a ? `${a.address_line}, ${a.district}` : o.order_no}
					</span>
					{#if leg}
						<span class="block text-note font-medium text-primary tabular-nums">
							{md.detail.way(distanceText(leg.distance, locale.current), minutesOf(leg.duration))}
						</span>
					{:else if noPin}
						<span class="block text-note font-medium text-warning-text">{m.trip.noPin}</span>
					{/if}
				{:else}
					{#if stop.fail_reason}
						<span class="block text-note text-destructive">
							{mv.fail.reasons[stop.fail_reason]}
						</span>
					{:else if stop.receiver_name}
						<span class="block text-note text-muted-foreground">
							{mv.receivedBy(stop.receiver_name)}
						</span>
					{/if}
					{#if stop.finished_at}
						<span class="block text-note text-muted-foreground tabular-nums">
							{formatDateTime(stop.finished_at, locale.current)}
						</span>
					{/if}
				{/if}
			</span>
			<ChevronDownIcon
				class="mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform {open
					? 'rotate-180'
					: ''}"
				aria-hidden="true"
			/>
			<span class="sr-only">{m.trip.details}</span>
		</button>

		{#if open}
			<div
				class="space-y-3 pt-3"
				transition:slide={{ duration: prefersReducedMotion.current ? 0 : 180 }}
			>
				{#if a}
					<p class="text-base wrap-break-word">
						{a.address_line}, {a.village}, {a.district}, {a.city}
					</p>
				{/if}
				{#each [a?.note, o.note, stop.note].filter(Boolean) as n, i (i)}
					<p class="text-note wrap-break-word text-muted-foreground">“{n}”</p>
				{/each}
				<div class="rounded-xl bg-muted/60 p-3">
					<p class="mb-1 font-mono text-note text-muted-foreground">{o.order_no}</p>
					<StopItems {stop} />
				</div>
				{#if stop.photo_url}
					<a
						href={stop.photo_url}
						target="_blank"
						rel="noopener"
						class="block w-fit rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<img
							src={stop.photo_url}
							alt={mv.photo}
							loading="lazy"
							class="size-24 rounded-xl border object-cover"
						/>
					</a>
				{/if}
				{#if active && stop.status !== 'delivered'}<StopContact {stop} />{/if}
				{#if noPin}
					<Button variant="outline" class="h-12 w-full" onclick={() => (pinOpen = true)}>
						<MapPinPlusIcon aria-hidden="true" />{md.pin.add}
					</Button>
				{/if}
				{#if trip.status === 'on_road' && waiting}
					<HeadButton {trip} {stop} {onDone} {onStale} />
				{/if}
			</div>
		{/if}
		{#if trip.status === 'on_road' && stop.status === 'failed'}
			<div class="pt-3"><HeadButton {trip} {stop} {onDone} {onStale} /></div>
		{/if}
	</div>
</li>

{#if noPin}<PinDialog bind:open={pinOpen} {trip} {stop} {onDone} />{/if}
