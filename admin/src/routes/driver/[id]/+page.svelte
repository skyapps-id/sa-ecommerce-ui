<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { onDestroy } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import FlagIcon from '@lucide/svelte/icons/flag';
	import LocateFixedIcon from '@lucide/svelte/icons/locate-fixed';
	import LocateOffIcon from '@lucide/svelte/icons/locate-off';
	import MapIcon from '@lucide/svelte/icons/map';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import type { Trip } from '@sa-ecommerce/api';
	import { page } from '$app/state';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import ConfirmDialog from '#lib/components/delivery/ConfirmDialog.svelte';
	import StopCard from '#lib/components/delivery/StopCard.svelte';
	import TripMap from '#lib/components/delivery/TripMap.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { canFinish, distanceText, stopsLeft, tripVariant } from '#lib/delivery.js';
	import { DriverLocation } from '#lib/driver-location.svelte.js';
	import { formatRupiah } from '#lib/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import { tripRouteQuery } from '#lib/trip-route.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const mv = $derived(md.drive);
	const id = $derived(page.params.id ?? '');
	const queryClient = useQueryClient();

	const tripQ = createQuery(() => ({
		queryKey: ['trips', 'detail', id],
		queryFn: () => api.admin.delivery.get(id),
		refetchInterval: 20_000,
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
	let mapOpen = $state(false);

	function updated(x: Trip) {
		queryClient.setQueryData(['trips', 'detail', x.id], x);
		void queryClient.invalidateQueries({ queryKey: ['trips', 'mine'] });
		// The next destination moves to the top.
		window.scrollTo({ top: 0 });
	}

	const gps = new DriverLocation((p) => api.admin.delivery.position(id, p));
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

<Button href="/driver" variant="ghost" class="-ml-3 h-11 w-fit">
	<ArrowLeftIcon aria-hidden="true" />{mv.back}
</Button>

{#if tripQ.isPending}
	<Skeleton class="h-16 w-full rounded-xl" />
	<Skeleton class="h-64 w-full rounded-xl" />
{:else if !trip}
	<p class="rounded-xl border bg-card py-10 text-center text-destructive">
		{errorMessage(tripQ.error)}
	</p>
{:else}
	<header class="space-y-4 rounded-2xl border bg-card p-4 shadow-xs">
		<div>
			<div class="flex items-center justify-between gap-3">
				<h1 class="text-lg font-bold">
					{trip.status === 'assigned'
						? mv.stopsN(trip.stop_count)
						: md.delivered(trip.delivered_count, trip.stop_count)}
				</h1>
				<Badge variant={tripVariant(trip.status)}>{md.status[trip.status]}</Badge>
			</div>
			<p class="font-mono text-xs text-muted-foreground">{trip.number}</p>
		</div>
		<div class="flex gap-1" aria-hidden="true">
			{#each trip.stops as s (s.id)}
				<span
					class="h-2 flex-1 rounded-full {s.status === 'delivered'
						? 'bg-success'
						: s.status === 'failed'
							? 'bg-destructive'
							: s.status === 'heading'
								? 'animate-pulse bg-primary motion-reduce:animate-none'
								: 'bg-muted-foreground/25'}"
				></span>
			{/each}
		</div>
		<dl class="grid grid-cols-3 divide-x text-center">
			{#each figures as f (f.label)}
				<div class="min-w-0 px-1">
					<dd class="text-base font-bold tabular-nums">{f.value}</dd>
					<dt class="text-xs text-muted-foreground">{f.label}</dt>
				</div>
			{/each}
		</dl>
		{#if trip.notes}
			<p class="rounded-lg bg-muted/60 px-3 py-2 text-sm wrap-break-word">{trip.notes}</p>
		{/if}
		{#if left.some((s) => s.order.address?.latitude != null)}
			<Button variant="outline" class="h-11 w-full" onclick={() => (mapOpen = true)}>
				<MapIcon aria-hidden="true" />{mv.seeRoute}
				{#if routeQ.data?.line.length}
					<span class="font-normal text-muted-foreground tabular-nums">
						{distanceText(routeQ.data.distance, locale.current)}
					</span>
				{/if}
			</Button>
		{/if}
	</header>

	{#if sharing && gps.state !== 'off'}
		<p
			class="flex items-start gap-2 rounded-lg px-3 py-2 text-sm {gps.state === 'on' ||
			gps.state === 'waiting'
				? 'bg-success/10 text-success-text'
				: 'bg-warning/10 text-warning-text'}"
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
		<section class="space-y-3" aria-label={md.detail.stops}>
			{#each left as s, i (s.id)}
				<StopCard
					{trip}
					stop={s}
					next={i === 0 && trip.status === 'on_road'}
					leg={legs.get(s.id)}
					onDone={updated}
					onStale={() => tripQ.refetch()}
				/>
			{/each}
		</section>
	{/if}
	{#if visited.length}
		<section class="space-y-3">
			<h2 class="font-semibold">{mv.visited}</h2>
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

	{#if trip.status === 'assigned' || canFinish(trip)}
		<div class="sticky bottom-0 -mx-4 border-t bg-background/95 p-4 backdrop-blur">
			{#if trip.status === 'assigned'}
				<Button class="h-12 w-full text-base" onclick={() => (startOpen = true)}>
					<NavigationIcon aria-hidden="true" />{md.detail.start}
				</Button>
			{:else}
				<p class="mb-2 text-center text-sm text-muted-foreground">{md.detail.finishHelp}</p>
				<Button
					class="h-12 w-full text-base"
					disabled={step.isPending}
					onclick={() => step.mutate('finish')}
				>
					<FlagIcon aria-hidden="true" />{md.detail.finish}
				</Button>
			{/if}
		</div>
	{/if}

	<Dialog.Root bind:open={mapOpen}>
		<Dialog.Content class="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
			<Dialog.Header>
				<Dialog.Title>{mv.route}</Dialog.Title>
				<Dialog.Description>{mv.routeHelp}</Dialog.Description>
			</Dialog.Header>
			<div><TripMap {trip} class="h-[60dvh]" /></div>
		</Dialog.Content>
	</Dialog.Root>

	<ConfirmDialog
		bind:open={startOpen}
		title={md.detail.startTitle}
		text={md.detail.startText}
		action={md.detail.start}
		busy={step.isPending}
		onConfirm={() => step.mutate('start')}
	/>
{/if}
