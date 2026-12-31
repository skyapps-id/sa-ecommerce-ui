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
	import XIcon from '@lucide/svelte/icons/x';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { brand } from '#lib/brand.svelte.js';
	import { directionsLink, stopVariant, whatsappLink } from '#lib/delivery.js';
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
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	let { trip, stop, link = false, act = true, onDone, onStale }: Props = $props();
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
		heading && 'border-primary ring-1 ring-primary'
	)}
>
	<div class="flex items-start gap-3">
		<span
			class="grid size-8 shrink-0 place-items-center rounded-full text-note font-bold tabular-nums {stop.status ===
			'delivered'
				? 'bg-success/10 text-success-text'
				: stop.status === 'failed'
					? 'bg-destructive/10 text-destructive'
					: heading
						? 'bg-primary text-primary-foreground'
						: 'bg-muted text-muted-foreground'}"
			aria-hidden="true"
		>
			{#if stop.status === 'delivered'}<CheckIcon class="size-4" />
			{:else if stop.status === 'failed'}<XIcon class="size-4" />
			{:else}{stop.seq}{/if}
		</span>
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
				<h3 class="min-w-0 truncate text-base font-semibold">
					{a?.recipient_name ?? o.contact_name}
				</h3>
				<Badge variant={stopVariant(stop.status)}>{md.stopStatus[stop.status]}</Badge>
			</div>
			<p class="text-note text-muted-foreground">
				{#if link}
					<a href="/orders/{o.order_no}" class="font-mono hover:underline">{o.order_no}</a>
				{:else}<span class="font-mono">{o.order_no}</span>{/if}
				· {mv.items(count)}
			</p>
			{#if a}
				<p class="mt-2 text-base wrap-break-word">
					{a.address_line}, {a.village}, {a.district}, {a.city}
				</p>
				{#if a.note}<p class="mt-0.5 text-note text-muted-foreground italic">{a.note}</p>{/if}
			{/if}
			{#if o.note}<p class="mt-0.5 text-note text-muted-foreground italic">
					{o.note}
				</p>{/if}
		</div>
	</div>

	{#if noPin}
		<div
			class="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed py-2 pr-2 pl-3"
		>
			<p class="text-note text-muted-foreground">{md.pin.missing}</p>
			<Button variant="outline" class="h-11 shrink-0" onclick={() => (pinOpen = true)}>
				<MapPinPlusIcon aria-hidden="true" />{md.pin.add}
			</Button>
		</div>
	{/if}

	{#if heading || !act}
		<ul class="mt-3 space-y-1 border-t pt-3 text-note">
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

	<div
		class="mt-4 flex items-baseline justify-between rounded-lg px-3 py-2 text-note {due
			? 'bg-warning/10 text-warning-text'
			: 'bg-muted/60 text-muted-foreground'}"
	>
		{#if due}
			<span class="font-medium">{mv.collect}</span>
			<span class="text-base font-bold tabular-nums">{formatRupiah(o.cod_due)}</span>
		{:else}
			<span>{mv.paid}</span>
			<span class="tabular-nums">{formatRupiah(o.total)}</span>
		{/if}
	</div>

	{#if stop.status === 'delivered' || stop.status === 'failed'}
		<div class="mt-3 flex items-start justify-between gap-3 text-note">
			<div class="min-w-0">
				{#if stop.receiver_name}<p>{mv.receivedBy(stop.receiver_name)}</p>{/if}
				{#if stop.fail_reason}
					<p class="text-destructive">{mv.fail.reasons[stop.fail_reason]}</p>
				{/if}
				{#if stop.note}<p class="wrap-break-word text-muted-foreground">{stop.note}</p>{/if}
				{#if stop.finished_at}
					<p class="text-note text-muted-foreground">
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
		<div class="mt-4 flex gap-2">
			{@render reach()}
			<Button class="h-11 min-w-0 flex-1 text-base" onclick={() => (arriveOpen = true)}>
				<PackageCheckIcon aria-hidden="true" />{mv.arrived}
			</Button>
		</div>
		<!-- Seldom needed and hard to take back: away from the thumb, and red. -->
		<Button
			variant="ghost"
			class="mt-2 h-11 w-full text-destructive hover:text-destructive"
			onclick={() => (failOpen = true)}
		>
			{mv.failed}
		</Button>
	{:else if act && onRoad && (stop.status === 'pending' || stop.status === 'failed')}
		<Button
			variant="outline"
			class="mt-4 h-11 w-full text-base"
			disabled={head.isPending}
			onclick={() => head.mutate()}
		>
			<NavigationIcon aria-hidden="true" />{stop.status === 'failed' ? mv.again : mv.head}
		</Button>
	{/if}
</article>

{#snippet reach()}
	<Button
		variant="outline"
		size="icon"
		class="size-11 shrink-0 bg-card"
		href="tel:{phone}"
		aria-label={mv.call}
	>
		<PhoneIcon aria-hidden="true" />
	</Button>
	<Button
		variant="outline"
		size="icon"
		class="size-11 shrink-0 bg-card"
		href={whatsappLink(phone, mv.contact(a?.recipient_name ?? '', brand.name, o.order_no))}
		target="_blank"
		rel="noopener"
		aria-label={mv.whatsapp}
	>
		<MessageCircleIcon aria-hidden="true" />
	</Button>
	{#if a}
		<Button
			variant="outline"
			size="icon"
			class="size-11 shrink-0 bg-card"
			href={directionsLink(a)}
			target="_blank"
			rel="noopener"
			aria-label={mv.navigate}
		>
			<MapPinnedIcon aria-hidden="true" />
		</Button>
	{/if}
{/snippet}

{#if act}
	<ArriveDialog bind:open={arriveOpen} tripId={trip.id} {stop} {onDone} {onStale} />
	<PinDialog bind:open={pinOpen} {trip} {stop} {onDone} />
	<FailDialog bind:open={failOpen} tripId={trip.id} {stop} {onDone} {onStale} />
{/if}
