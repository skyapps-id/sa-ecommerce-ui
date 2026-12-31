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
	import type { Trip } from '@sa-ecommerce/api';
	import { PUBLIC_DEMO_GPS } from '$app/env/public';
	import { page } from '$app/state';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import ConfirmDialog from '@sa-ecommerce/ui/components/delivery/ConfirmDialog.svelte';
	import StopCard from '@sa-ecommerce/ui/components/delivery/StopCard.svelte';
	import TripProgress from '@sa-ecommerce/ui/components/delivery/TripProgress.svelte';
	import TripMap from '@sa-ecommerce/ui/components/delivery/TripMap.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { canFinish, stopsLeft, tripVariant } from '@sa-ecommerce/ui/delivery.js';
	import { DriverLocation } from '#lib/driver-location.svelte.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { session } from '@sa-ecommerce/ui/session.svelte.js';
	import { tripRouteQuery } from '@sa-ecommerce/ui/trip-route.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const mv = $derived(md.drive);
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
	const legs = $derived(new Map((routeQ.data?.legs ?? []).map((l) => [l.stop_id, l])));
	const figures = $derived([
		{ label: mv.stats.remaining, value: String(left.length) },
		{
			label: mv.stats.toCollect,
			value: formatRupiah(String(left.reduce((n, s) => n + Number(s.order.cod_due), 0)))
		},
		{ label: mv.stats.held, value: formatRupiah(trip?.cash_held ?? '0') }
	]);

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

<header>
	<div class="flex min-h-11 items-center gap-1">
		<Button
			href="/"
			variant="ghost"
			size="icon"
			class="-ml-3 size-11 shrink-0"
			aria-label={mv.back}
		>
			<ArrowLeftIcon class="size-5" aria-hidden="true" />
		</Button>
		{#if trip}
			<h1 class="min-w-0 flex-1 text-base font-semibold tabular-nums">
				{trip.status === 'assigned'
					? mv.stopsN(trip.stop_count)
					: md.delivered(trip.delivered_count, trip.stop_count)}
			</h1>
			<Badge variant={tripVariant(trip.status)}>{md.status[trip.status]}</Badge>
		{/if}
	</div>
	{#if trip}<TripProgress stops={trip.stops} class="mt-2" />{/if}
</header>

{#if tripQ.isPending}
	<Skeleton class="h-16 w-full rounded-xl" />
	<Skeleton class="h-64 w-full rounded-xl" />
{:else if !trip}
	<p class="rounded-xl border bg-card py-10 text-center text-destructive">
		{errorMessage(tripQ.error)}
	</p>
{:else}
	{#if left.length}
		<section aria-label={mv.route}>
			<TripMap {trip} class="h-80" onDone={updated} at={gps.at} total={left.length > 1} />
		</section>
	{/if}

	{#if sharing && PUBLIC_DEMO_GPS}
		<p class="flex items-start gap-2 rounded-lg bg-warning/10 p-3 text-note text-warning-text">
			<FlaskConicalIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<span>{mv.gps.demo}</span>
		</p>
	{:else if sharing && gps.state !== 'off'}
		<p
			class="flex items-start gap-2 text-note {gps.state === 'on' || gps.state === 'waiting'
				? 'text-success-text'
				: 'rounded-lg bg-warning/10 p-3 text-warning-text'}"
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

	{#if left.length}
		<section class="space-y-4" aria-label={md.detail.stops}>
			{#each left as s, i (s.id)}
				<StopCard
					{trip}
					stop={s}
					next={i === 0 && trip.status === 'on_road'}
					dock={i === 0 && trip.status === 'on_road'}
					fromStore={routeQ.data?.from_store}
					leg={legs.get(s.id)}
					onDone={updated}
					onStale={() => tripQ.refetch()}
				/>
			{/each}
		</section>
	{/if}

	<section class="rounded-xl border bg-card p-4 shadow-xs">
		<dl class="grid grid-cols-3 divide-x text-center">
			{#each figures as f (f.label)}
				<div class="min-w-0 px-2">
					<dd class="text-base font-bold tabular-nums">{f.value}</dd>
					<dt class="text-note text-muted-foreground">{f.label}</dt>
				</div>
			{/each}
		</dl>
		{#if trip.notes}
			<p class="mt-4 border-t pt-4 text-base wrap-break-word">{trip.notes}</p>
		{/if}
		<p class="mt-4 border-t pt-4 text-note text-muted-foreground">{trip.number}</p>
	</section>

	{#if visited.length}
		<section class="space-y-4">
			<h2 class="text-base font-semibold">{mv.visited}</h2>
			{#each visited as s (s.id)}
				<StopCard
					{trip}
					stop={s}
					brief={s.status === 'delivered'}
					onDone={updated}
					onStale={() => tripQ.refetch()}
				/>
			{/each}
		</section>
	{/if}

	<!-- Room for the bar at the foot. -->
	<div class="h-24" aria-hidden="true"></div>
	{#if trip.status === 'assigned' || canFinish(trip)}
		<div
			class="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur"
		>
			<div class="mx-auto max-w-lg">
				{#if trip.status === 'assigned'}
					<Button class="h-12 w-full text-base" onclick={() => (startOpen = true)}>
						<NavigationIcon aria-hidden="true" />{md.detail.start}
					</Button>
				{:else}
					<p class="mb-2 text-center text-note text-muted-foreground">{md.detail.finishHelp}</p>
					<Button
						class="h-12 w-full text-base"
						disabled={step.isPending}
						onclick={() => step.mutate('finish')}
					>
						<FlagIcon aria-hidden="true" />{md.detail.finish}
					</Button>
				{/if}
			</div>
		</div>
	{/if}

	<ConfirmDialog
		bind:open={startOpen}
		title={md.detail.startTitle}
		text={md.detail.startText}
		action={md.detail.start}
		busy={step.isPending}
		onConfirm={() => step.mutate('start')}
	/>
{/if}
