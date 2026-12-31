<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { onDestroy } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import FlagIcon from '@lucide/svelte/icons/flag';
	import LocateFixedIcon from '@lucide/svelte/icons/locate-fixed';
	import LocateOffIcon from '@lucide/svelte/icons/locate-off';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import { PUBLIC_DEMO_GPS } from '$app/env/public';
	import { page } from '$app/state';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import ConfirmDialog from '@sa-ecommerce/ui/components/delivery/ConfirmDialog.svelte';
	import TripProgress from '@sa-ecommerce/ui/components/delivery/TripProgress.svelte';
	import TripMap from '@sa-ecommerce/ui/components/delivery/TripMap.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import {
		canFinish,
		distanceText,
		minutesOf,
		stopsLeft,
		tripVariant
	} from '@sa-ecommerce/ui/delivery.js';
	import Dock from '#lib/components/Dock.svelte';
	import NextStop from '#lib/components/NextStop.svelte';
	import StopRow from '#lib/components/StopRow.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';
	import { DriverLocation } from '#lib/driver-location.svelte.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { session } from '@sa-ecommerce/ui/session.svelte.js';
	import { tripRouteQuery } from '@sa-ecommerce/ui/trip-route.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const mv = $derived(md.drive);
	const mo = $derived(own());
	const id = $derived(page.params.id ?? '');
	const queryClient = useQueryClient();

	const tripQ = createQuery(() => ({
		queryKey: ['trips', 'detail', id],
		queryFn: () => api.admin.delivery.get(id),
		refetchInterval: 10_000,
		refetchOnWindowFocus: true
	}));
	const trip = $derived(tripQ.data);
	const left = $derived(stopsLeft(trip?.stops ?? []));
	/** The failed ones first: they can be tried again. */
	const visited = $derived(
		(trip?.stops ?? [])
			.filter((s) => s.status === 'failed' || s.status === 'delivered')
			.sort(
				(a, b) => Number(b.status === 'failed') - Number(a.status === 'failed') || a.seq - b.seq
			)
	);
	const routeQ = tripRouteQuery(() => trip);
	const route = $derived(routeQ.data);
	const legs = $derived(new Map((route?.legs ?? []).map((l) => [l.stop_id, l])));
	const later = $derived(trip?.status === 'on_road' ? left.slice(1) : left);
	const toCollect = $derived(left.reduce((n, s) => n + Number(s.order.cod_due), 0));
	const failed = $derived(visited.filter((s) => s.status === 'failed').length);
	const noPins = $derived(
		left.filter((s) => s.order.address && s.order.address.latitude == null).length
	);

	function updated(x: Trip) {
		queryClient.setQueryData(['trips', 'detail', x.id], x);
		void queryClient.invalidateQueries({ queryKey: ['trips', 'mine'] });
		// The next destination moves to the top.
		window.scrollTo({ top: 0 });
	}

	/** The minutes on screen count from the last report: from another day until the first of now. */
	let reported = false;
	const gps = new DriverLocation(
		async (p) => {
			await api.admin.delivery.position(id, p);
			if (!reported) void routeQ.refetch();
			reported = true;
		},
		PUBLIC_DEMO_GPS ? demoLeg : undefined
	);
	/** The road to the next stop, once known; they drive it only after "head here". */
	function demoLeg() {
		const going = left[0]?.status === 'heading';
		const way = routeQ.data;
		const first = way?.legs[0];
		if (!first || first.stop_id !== left[0]?.id) return { leg: null, going };
		return { leg: { stopId: first.stop_id, line: way.line, distance: first.distance }, going };
	}
	const sharing = $derived(trip?.status === 'on_road' && trip.driver.id === session.admin?.id);
	$effect(() => {
		if (sharing) gps.start();
		else gps.stop();
	});
	onDestroy(() => gps.stop());

	let startOpen = $state(false);
	const step = createMutation(() => ({
		mutationFn: (s: 'start' | 'finish') => api.admin.delivery[s](id),
		onSuccess: (x, s) => {
			toast.success(s === 'start' ? md.detail.started : md.detail.finished);
			startOpen = false;
			updated(x);
		},
		onError: (e) => {
			startOpen = false;
			toast.error(errorMessage(e));
			void tripQ.refetch();
		}
	}));
</script>

<svelte:head><title>{trip?.number ?? mv.title}</title></svelte:head>

{#snippet stops(trip: Trip, title: string, list: TripStop[], note = '')}
	<section class="overflow-hidden rounded-2xl border bg-card shadow-sm">
		<div class="border-b p-4">
			<h2 class="text-base font-semibold">{title}</h2>
			{#if note}<p class="text-note text-muted-foreground tabular-nums">{note}</p>{/if}
		</div>
		<ol>
			{#each list as s, i (s.id)}
				<StopRow
					{trip}
					stop={s}
					leg={s.status === 'pending' ? legs.get(s.id) : undefined}
					last={i === list.length - 1}
					onDone={updated}
					onStale={() => tripQ.refetch()}
				/>
			{/each}
		</ol>
	</section>
{/snippet}

<main class="three-sizes lg:flex">
	{#if trip && left.length}
		<!-- Stays while the panel slides over it. -->
		<section
			class="under-panel sticky top-0 h-[40svh] lg:h-svh lg:min-w-0 lg:flex-1"
			aria-label={mv.route}
		>
			<TripMap {trip} bare class="h-full" onDone={updated} at={gps.at} />
		</section>
	{/if}

	<div
		class="relative z-10 bg-background {trip && left.length
			? '-mt-6 rounded-t-3xl shadow-[0_-4px_16px_rgb(15_23_42/0.12)] lg:mt-0 lg:min-h-svh lg:w-md lg:shrink-0 lg:rounded-none lg:border-l lg:shadow-none'
			: 'mx-auto min-h-svh max-w-lg'}"
	>
		<header
			class="sticky top-0 z-20 rounded-t-3xl bg-background px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 lg:rounded-none"
		>
			<div class="flex min-h-12 items-center gap-1">
				<Button
					href="/"
					variant="ghost"
					size="icon"
					class="-ml-3 size-12 shrink-0"
					aria-label={mv.back}
				>
					<ArrowLeftIcon class="size-5" aria-hidden="true" />
				</Button>
				{#if trip}
					<h1 class="min-w-0 flex-1 text-base font-bold tabular-nums">
						{trip.status === 'assigned'
							? mv.stopsN(trip.stop_count)
							: md.delivered(trip.delivered_count, trip.stop_count)}
					</h1>
					<Badge variant={tripVariant(trip.status)}>{md.status[trip.status]}</Badge>
				{/if}
			</div>
			{#if trip}<TripProgress stops={trip.stops} class="mt-1" />{/if}
		</header>

		<div class="space-y-4 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))]">
			{#if tripQ.isPending}
				<Skeleton class="h-48 w-full rounded-2xl" />
				<Skeleton class="h-64 w-full rounded-2xl" />
			{:else if !trip}
				<div class="rounded-2xl border bg-card p-6 text-center" role="alert">
					<p class="text-base text-destructive">{errorMessage(tripQ.error)}</p>
					<Button variant="outline" class="mt-4 h-12" onclick={() => tripQ.refetch()}>
						{m.common.retry}
					</Button>
				</div>
			{:else}
				{#if sharing && PUBLIC_DEMO_GPS}
					<p class="flex items-center gap-2 text-note text-warning-text">
						<FlaskConicalIcon class="size-4 shrink-0" aria-hidden="true" />{mo.trip.demo}
					</p>
				{:else if sharing && gps.state !== 'off'}
					<p
						class="flex items-start gap-2 text-note {gps.state === 'on' || gps.state === 'waiting'
							? 'text-success-text'
							: 'rounded-xl bg-warning/10 p-3 text-warning-text'}"
						role="status"
					>
						{#if gps.state === 'on' || gps.state === 'waiting'}
							<LocateFixedIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						{:else}
							<LocateOffIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						{/if}
						<span>{mv.gps[gps.state]}{gps.state === 'on' ? `. ${mv.gps.keepOpen}` : ''}</span>
					</p>
				{/if}

				{#if left[0] && trip.status === 'on_road'}
					{#key left[0].id}
						<NextStop
							{trip}
							stop={left[0]}
							leg={legs.get(left[0].id)}
							fromStore={routeQ.data?.from_store}
							onDone={updated}
							onStale={() => tripQ.refetch()}
						/>
					{/key}
				{:else if canFinish(trip)}
					<section
						class="flex flex-col items-center rounded-2xl border bg-card px-6 py-8 text-center shadow-sm"
					>
						<Vehicle vehicle={trip.driver.vehicle} />
						<h2 class="mt-4 text-base font-bold">{mo.trip.allVisited}</h2>
						{#if failed}
							<p class="mt-1 text-base text-destructive">{mo.trip.bringBack(failed)}</p>
						{/if}
					</section>
				{/if}

				{#if trip.notes}
					<div class="flex gap-3 rounded-2xl border bg-card p-4 shadow-sm">
						<StickyNoteIcon class="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
						<div class="min-w-0">
							<h2 class="text-note text-muted-foreground">{mo.trip.note}</h2>
							<p class="text-base wrap-break-word">{trip.notes}</p>
						</div>
					</div>
				{/if}

				{#if later.length}
					{@render stops(
						trip,
						trip.status === 'on_road' ? mo.trip.later : mo.trip.stops,
						later,
						trip.status === 'assigned' && route?.line.length
							? mo.way.whole(
									distanceText(route.distance, locale.current),
									minutesOf(route.duration)
								)
							: ''
					)}
				{/if}
				{#if noPins}
					<p class="text-note text-warning-text">{md.detail.noPinN(noPins)}</p>
				{/if}

				{#if visited.length}{@render stops(trip, mv.visited, visited)}{/if}

				<section class="rounded-2xl border bg-card p-4 shadow-sm">
					<dl class="space-y-2 text-base">
						{#if left.length}
							<div class="flex justify-between gap-3">
								<dt>{mo.trip.toCollect}</dt>
								<dd class="font-bold tabular-nums">{formatRupiah(String(toCollect))}</dd>
							</div>
						{/if}
						{#if trip.status !== 'assigned'}
							<div
								class="flex justify-between gap-3 {Number(trip.cash_held) > 0
									? 'text-warning-text'
									: ''}"
							>
								<dt>{mo.trip.held}</dt>
								<dd class="font-bold tabular-nums">{formatRupiah(trip.cash_held)}</dd>
							</div>
						{/if}
					</dl>
					<p class="mt-3 border-t pt-3 text-note text-muted-foreground tabular-nums">
						{trip.number} · {formatDateTime(trip.started_at ?? trip.created_at, locale.current)}
					</p>
				</section>

				{#if trip.status === 'assigned'}
					<Dock>
						<Button class="h-12 w-full" onclick={() => (startOpen = true)}>
							<NavigationIcon aria-hidden="true" />{md.detail.start}
						</Button>
					</Dock>
				{:else if canFinish(trip)}
					<Dock>
						<Button
							class="h-12 w-full"
							disabled={step.isPending}
							onclick={() => step.mutate('finish')}
						>
							<FlagIcon aria-hidden="true" />{md.detail.finish}
						</Button>
					</Dock>
				{/if}
			{/if}
		</div>
	</div>
</main>

<ConfirmDialog
	bind:open={startOpen}
	title={md.detail.startTitle}
	text={md.detail.startText}
	action={md.detail.start}
	busy={step.isPending}
	onConfirm={() => step.mutate('start')}
/>
