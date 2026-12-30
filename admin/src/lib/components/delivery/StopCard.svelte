<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CheckIcon from '@lucide/svelte/icons/check';
	import MapPinPlusIcon from '@lucide/svelte/icons/map-pin-plus';
	import MapPinnedIcon from '@lucide/svelte/icons/map-pinned';
	import MessageCircleIcon from '@lucide/svelte/icons/message-circle';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import PackageCheckIcon from '@lucide/svelte/icons/package-check';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import RouteIcon from '@lucide/svelte/icons/route';
	import XIcon from '@lucide/svelte/icons/x';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { brand } from '#lib/brand.svelte.js';
	import {
		directionsLink,
		distanceText,
		minutesOf,
		stopVariant,
		whatsappLink
	} from '#lib/delivery.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';
	import ArriveDialog from './ArriveDialog.svelte';
	import FailDialog from './FailDialog.svelte';
	import PinDialog from './PinDialog.svelte';

	interface Props {
		trip: Trip;
		stop: TripStop;
		/** The order opens in the dashboard. */
		link?: boolean;
		/** Shows what to do at the door: for the driver, or the office for them. */
		act?: boolean;
		/** The one to go to now. */
		next?: boolean;
		/** From the stop before it, or from the driver. */
		leg?: { distance: number; duration: number };
		/** Only what came of it, for stops already visited. */
		brief?: boolean;
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	let {
		trip,
		stop,
		link = false,
		act = true,
		next = false,
		leg,
		brief = false,
		onDone,
		onStale
	}: Props = $props();
	const md = $derived(t().delivery);
	const mv = $derived(md.drive);

	const o = $derived(stop.order);
	const a = $derived(o.address);
	const heading = $derived(stop.status === 'heading');
	const onRoad = $derived(trip.status === 'on_road');
	const phone = $derived(a?.phone || o.phone);
	const due = $derived(Number(o.cod_due) > 0);
	const count = $derived(o.items.reduce((n, it) => n + it.quantity, 0));

	let arriveOpen = $state(false);
	let failOpen = $state(false);
	let pinOpen = $state(false);
	/** Without a pin this stop is not on the route. */
	const noPin = $derived(
		act &&
			!!a &&
			a.latitude == null &&
			(trip.status === 'assigned' || onRoad) &&
			(heading || stop.status === 'pending')
	);

	const head = createMutation(() => ({
		mutationFn: () => api.admin.delivery.head(trip.id, stop.id),
		onSuccess: onDone,
		onError: (e) => {
			toast.error(errorMessage(e));
			onStale();
		}
	}));
</script>

<article
	class={cn(
		'rounded-xl border bg-card p-4 shadow-xs',
		(heading || next) && 'border-primary ring-1 ring-primary'
	)}
>
	<div class="flex items-start gap-3">
		<span
			class={cn(
				'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums',
				stop.status === 'delivered'
					? 'bg-success/10 text-success-text'
					: stop.status === 'failed'
						? 'bg-destructive/10 text-destructive'
						: heading || next
							? 'bg-primary text-primary-foreground'
							: 'bg-muted text-muted-foreground'
			)}
			aria-hidden="true"
		>
			{#if stop.status === 'delivered'}<CheckIcon class="size-4" />
			{:else if stop.status === 'failed'}<XIcon class="size-4" />
			{:else}{stop.seq}{/if}
		</span>
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
				<h3 class="min-w-0 truncate font-semibold">{a?.recipient_name ?? o.contact_name}</h3>
				<Badge variant={stopVariant(stop.status)}>{md.stopStatus[stop.status]}</Badge>
			</div>
			<p class="text-xs text-muted-foreground">
				{#if link}
					<a href="/orders/{o.order_no}" class="font-mono hover:underline">{o.order_no}</a>
				{:else}<span class="font-mono">{o.order_no}</span>{/if}
				· {mv.items(count)}
			</p>
			{#if a && !brief}
				<p class="mt-2 text-sm leading-relaxed wrap-break-word">
					{a.address_line}, {a.village}, {a.district}, {a.city}
				</p>
				{#if a.note}<p class="mt-0.5 text-sm text-muted-foreground italic">{a.note}</p>{/if}
			{/if}
			{#if o.note && !brief}<p class="mt-0.5 text-sm text-muted-foreground italic">{o.note}</p>{/if}
			{#if leg}
				<p class="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-primary tabular-nums">
					<RouteIcon class="size-4 shrink-0" aria-hidden="true" />
					{md.detail.way(distanceText(leg.distance, locale.current), minutesOf(leg.duration))}
				</p>
			{/if}
		</div>
	</div>

	{#if noPin}
		<div
			class="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed py-2 pr-2 pl-3"
		>
			<p class="text-sm text-muted-foreground">{md.pin.missing}</p>
			<Button variant="outline" class="h-11 shrink-0" onclick={() => (pinOpen = true)}>
				<MapPinPlusIcon aria-hidden="true" />{md.pin.add}
			</Button>
		</div>
	{/if}

	{#if heading || (!act && !brief)}
		<ul class="mt-3 space-y-1 border-t pt-3 text-sm">
			{#each o.items as it, i (i)}
				<li class="flex justify-between gap-3">
					<span class="min-w-0 truncate">
						{it.product_name}{it.variant_label ? ` (${it.variant_label})` : ''}
					</span>
					<span class="shrink-0 tabular-nums">×{it.quantity}</span>
				</li>
			{/each}
		</ul>
	{/if}

	{#if !brief}
		<div
			class={cn(
				'mt-3 flex items-baseline justify-between rounded-lg px-3 py-2 text-sm',
				due ? 'bg-warning/10 text-warning-text' : 'bg-muted/60 text-muted-foreground'
			)}
		>
			{#if due}
				<span class="font-medium">{mv.collect}</span>
				<span class="text-lg font-bold tabular-nums">{formatRupiah(o.cod_due)}</span>
			{:else}
				<span>{mv.paid}</span>
				<span class="tabular-nums">{formatRupiah(o.total)}</span>
			{/if}
		</div>
	{/if}

	{#if stop.status === 'delivered' || stop.status === 'failed'}
		<div class="mt-3 flex items-start justify-between gap-3 text-sm">
			<div class="min-w-0">
				{#if stop.receiver_name}<p>{mv.receivedBy(stop.receiver_name)}</p>{/if}
				{#if stop.fail_reason}
					<p class="text-destructive">{mv.fail.reasons[stop.fail_reason]}</p>
				{/if}
				{#if stop.note}<p class="wrap-break-word text-muted-foreground">{stop.note}</p>{/if}
				{#if stop.finished_at}
					<p class="text-xs text-muted-foreground">
						{formatDateTime(stop.finished_at, locale.current)}
					</p>
				{/if}
			</div>
			{#if stop.photo_url}
				<a href={stop.photo_url} target="_blank" rel="noopener" aria-label={mv.photo}>
					<img
						src={stop.photo_url}
						alt=""
						loading="lazy"
						class="size-14 rounded-md border object-cover"
					/>
				</a>
			{/if}
		</div>
	{/if}

	{#if act && heading}
		<div class="mt-3 grid grid-cols-3 gap-2">
			<Button variant="outline" class="h-11 px-2" href="tel:{phone}">
				<PhoneIcon aria-hidden="true" />{mv.call}
			</Button>
			<Button
				variant="outline"
				class="h-11 px-2"
				href={whatsappLink(phone, mv.contact(a?.recipient_name ?? '', brand.name, o.order_no))}
				target="_blank"
				rel="noopener"
			>
				<MessageCircleIcon aria-hidden="true" />{mv.whatsapp}
			</Button>
			{#if a}
				<Button
					variant="outline"
					class="h-11 px-2 whitespace-normal"
					href={directionsLink(a)}
					target="_blank"
					rel="noopener"
					aria-label={mv.navigate}
				>
					<MapPinnedIcon aria-hidden="true" />Maps
				</Button>
			{/if}
		</div>
		<div class="mt-2 grid grid-cols-[1fr_2fr] gap-2">
			<Button
				variant="outline"
				class="h-12 px-2 text-destructive hover:text-destructive"
				onclick={() => (failOpen = true)}
			>
				{mv.failed}
			</Button>
			<Button class="h-12 text-base" onclick={() => (arriveOpen = true)}>
				<PackageCheckIcon aria-hidden="true" />{mv.arrived}
			</Button>
		</div>
	{:else if act && onRoad && (stop.status === 'pending' || stop.status === 'failed')}
		<Button
			variant={next ? 'default' : 'outline'}
			class={cn('mt-3 w-full', next ? 'h-12 text-base' : 'h-11')}
			disabled={head.isPending}
			onclick={() => head.mutate()}
		>
			<NavigationIcon aria-hidden="true" />
			{stop.status === 'failed' ? mv.again : mv.head}
		</Button>
	{/if}
</article>

{#if act}
	<ArriveDialog bind:open={arriveOpen} tripId={trip.id} {stop} {onDone} {onStale} />
	<PinDialog bind:open={pinOpen} {trip} {stop} {onDone} />
	<FailDialog bind:open={failOpen} tripId={trip.id} {stop} {onDone} {onStale} />
{/if}
