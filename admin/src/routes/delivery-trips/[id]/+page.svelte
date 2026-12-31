<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import MessageCircleIcon from '@lucide/svelte/icons/message-circle';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import BanIcon from '@lucide/svelte/icons/ban';
	import FlagIcon from '@lucide/svelte/icons/flag';
	import HandCoinsIcon from '@lucide/svelte/icons/hand-coins';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { Trip } from '@sa-ecommerce/api';
	import { page } from '$app/state';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import ConfirmDialog from '@sa-ecommerce/ui/components/delivery/ConfirmDialog.svelte';
	import DepositDialog from '#lib/components/delivery/DepositDialog.svelte';
	import StopCard from '@sa-ecommerce/ui/components/delivery/StopCard.svelte';
	import TripProgress from '@sa-ecommerce/ui/components/delivery/TripProgress.svelte';
	import VehicleIcon from '#lib/components/delivery/VehicleIcon.svelte';
	import TripMap from '@sa-ecommerce/ui/components/delivery/TripMap.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import {
		canFinish,
		distanceText,
		minutesOf,
		stopsLeft,
		tripVariant,
		whatsappLink
	} from '@sa-ecommerce/ui/delivery.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { tripRouteQuery } from '@sa-ecommerce/ui/trip-route.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const mt = $derived(md.detail);
	const id = $derived(page.params.id ?? '');
	const queryClient = useQueryClient();

	const tripQ = createQuery(() => ({
		queryKey: ['trips', 'detail', id],
		queryFn: () => api.admin.delivery.get(id),
		// The driver works on it meanwhile.
		refetchInterval: (q) => (q.state.data?.status === 'on_road' ? 10_000 : 30_000)
	}));
	const trip = $derived(tripQ.data);
	const manage = $derived(may('delivery.manage'));
	const routeQ = tripRouteQuery(() => trip);
	const left = $derived(stopsLeft(trip?.stops ?? []));
	/** The one of now first, those already visited last. */
	const ordered = $derived([
		...left,
		...(trip?.stops ?? []).filter((s) => s.status === 'failed' || s.status === 'delivered')
	]);
	/** What the office wants to know most. */
	const now = $derived.by(() => {
		if (!trip) return { title: '', text: '', note: '' };
		const stop = left[0];
		const name = stop?.order.address?.recipient_name ?? stop?.order.contact_name ?? '';
		if (trip.status === 'done' || trip.status === 'cancelled')
			return { title: md.status[trip.status], text: '', note: '' };
		if (!stop) return { title: mt.allVisited, text: mt.finishHelp, note: '' };
		const leg = routeQ.data?.legs.find((l) => l.stop_id === stop.id);
		const text =
			trip.status === 'assigned'
				? mt.firstTo(name)
				: stop.status === 'heading'
					? mt.headsTo(trip.driver.name, name)
					: mt.nextTo(name);
		if (!leg) return { title: trip.status === 'assigned' ? mt.ready : mt.onTheWay, text, note: '' };
		const note = `${distanceText(leg.distance, locale.current)} · ${mt.estimate}`;
		const minutes = minutesOf(leg.duration);
		return {
			title: routeQ.data?.from_store
				? md.drive.minutesFromStore(minutes)
				: md.drive.minutes(minutes),
			text,
			note
		};
	});
	const facts = $derived.by(() => {
		if (!trip) return [];
		const at = (v: string | null) => (v ? formatDateTime(v, locale.current) : '');
		return (
			[
				[mt.created, at(trip.created_at)],
				[mt.startedAt, at(trip.started_at)],
				[mt.finishedAt, trip.status === 'done' ? at(trip.finished_at) : ''],
				[
					mt.lastSeen,
					trip.status === 'on_road'
						? trip.position
							? at(trip.position.updated_at)
							: mt.noPosition
						: ''
				]
			] as const
		).filter(([, v]) => v);
	});
	const hasPin = $derived(!!trip?.stops.some((s) => s.order.address?.latitude != null));

	const showMap = $derived(hasPin || trip?.status === 'assigned' || trip?.status === 'on_road');

	function updated(x: Trip) {
		queryClient.setQueryData(['trips', 'detail', x.id], x);
		void queryClient.invalidateQueries({ queryKey: ['trips', 'list'] });
		void queryClient.invalidateQueries({ queryKey: ['orders'] });
		void queryClient.invalidateQueries({ queryKey: ['drivers'] });
		void queryClient.invalidateQueries({ queryKey: ['cash'] });
	}

	type Step = 'start' | 'finish' | 'cancel';
	let asking = $state<'start' | 'cancel'>('start');
	let askOpen = $state(false);
	let depositOpen = $state(false);
	const step = createMutation(() => ({
		mutationFn: (s: Step) => api.admin.delivery[s](id),
		onSuccess: (x, s) => {
			toast.success(s === 'start' ? mt.started : s === 'finish' ? mt.finished : mt.cancelled);
			askOpen = false;
			updated(x);
		},
		onError: (e) => {
			askOpen = false;
			toast.error(errorMessage(e));
			void tripQ.refetch();
		}
	}));
	function ask(s: 'start' | 'cancel') {
		asking = s;
		askOpen = true;
	}
</script>

{#if tripQ.isPending}
	<Skeleton class="h-10 w-64" />
	<Skeleton class="h-96 w-full rounded-xl" />
{:else if !trip}
	<div class="rounded-xl border py-10 text-center">
		<p class="text-destructive">{errorMessage(tripQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/delivery-trips">{md.back}</Button>
	</div>
{:else}
	<PageHeader title={trip.number} back={{ href: '/delivery-trips', label: md.back }}>
		{#snippet actions()}
			<div class="flex flex-wrap justify-end gap-2">
				{#if manage && trip.status === 'assigned'}
					<Button
						variant="outline"
						class="text-destructive hover:text-destructive"
						onclick={() => ask('cancel')}
					>
						<BanIcon aria-hidden="true" />{mt.cancel}
					</Button>
					<Button variant="outline" href="/delivery-trips/{trip.id}/edit">
						<PencilIcon aria-hidden="true" />{mt.edit}
					</Button>
					<Button onclick={() => ask('start')}>
						<NavigationIcon aria-hidden="true" />{mt.start}
					</Button>
				{/if}
				{#if manage && canFinish(trip)}
					<Button disabled={step.isPending} onclick={() => step.mutate('finish')}>
						<FlagIcon aria-hidden="true" />{mt.finish}
					</Button>
				{/if}
				{#if may('delivery.deposit') && Number(trip.cash_held) > 0}
					<Button
						variant={canFinish(trip) ? 'outline' : 'default'}
						onclick={() => (depositOpen = true)}
					>
						<HandCoinsIcon aria-hidden="true" />{md.deposit.action}
					</Button>
				{/if}
			</div>
		{/snippet}
	</PageHeader>

	{#snippet stops()}
		<section class="space-y-4" aria-label={mt.stops}>
			<h2 class="text-base font-semibold">{mt.stops}</h2>
			{#each ordered as s (s.id)}
				<StopCard
					{trip}
					stop={s}
					link={may('order.view')}
					act={manage}
					onDone={updated}
					onStale={() => tripQ.refetch()}
				/>
			{/each}
		</section>
	{/snippet}

	<!-- With a map both columns end at the same line: it fills what its side has left, and
	     a long list of stops scrolls within a screen. -->
	<div
		class="three-sizes grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] {showMap ? '' : 'items-start'}"
	>
		<!-- What to know first; on a phone above the map. -->
		<div
			class="flex min-w-0 flex-col gap-4 lg:order-2 {showMap
				? 'lg:max-h-[max(46rem,calc(100dvh-11.5rem))]'
				: ''}"
		>
			<section class="shrink-0 rounded-xl border bg-card shadow-xs" aria-labelledby="trip-now">
				<div class="p-4">
					<div class="flex items-center justify-between gap-4">
						<p class="text-note text-muted-foreground">
							{md.delivered(trip.delivered_count, trip.stop_count)}{trip.failed_count
								? ` · ${md.failedN(trip.failed_count)}`
								: ''}
						</p>
						<Badge variant={tripVariant(trip.status)}>{md.status[trip.status]}</Badge>
					</div>
					<TripProgress stops={trip.stops} class="mt-2" />
					<div class="mt-4" aria-live="polite">
						<h2
							id="trip-now"
							class="text-title font-bold tracking-tight wrap-break-word tabular-nums"
						>
							{now.title}
						</h2>
						{#if now.text}<p class="mt-1 text-base wrap-break-word">{now.text}</p>{/if}
						{#if now.note}
							<p class="mt-1 text-note text-muted-foreground tabular-nums">{now.note}</p>
						{/if}
					</div>
				</div>
				<div class="flex items-center gap-3 border-t p-4">
					<VehicleIcon vehicle={trip.driver.vehicle} class="size-16 shrink-0" />
					<div class="min-w-0 flex-1">
						<p class="truncate text-base font-semibold">{trip.driver.name}</p>
						<p class="text-note text-muted-foreground">
							{[md.drivers.vehicles[trip.driver.vehicle], trip.driver.plate_no, trip.branch_name]
								.filter(Boolean)
								.join(' · ')}
						</p>
					</div>
					<Button
						variant="outline"
						size="icon"
						class="size-11 shrink-0"
						href="tel:{trip.driver.phone}"
						aria-label="{md.drive.call} {trip.driver.name}"
					>
						<PhoneIcon aria-hidden="true" />
					</Button>
					<Button
						variant="outline"
						size="icon"
						class="size-11 shrink-0"
						href={whatsappLink(trip.driver.phone, '')}
						target="_blank"
						rel="noopener"
						aria-label="{md.drive.whatsapp} {trip.driver.name}"
					>
						<MessageCircleIcon aria-hidden="true" />
					</Button>
				</div>
				{#if Number(trip.cash_collected) > 0}
					<dl class="space-y-2 border-t p-4 text-base">
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{mt.collected}</dt>
							<dd class="tabular-nums">{formatRupiah(trip.cash_collected)}</dd>
						</div>
						{#if Number(trip.cash_held) > 0}
							<div class="flex justify-between gap-4 font-semibold">
								<dt>{mt.held}</dt>
								<dd class="tabular-nums">{formatRupiah(trip.cash_held)}</dd>
							</div>
						{:else}
							<div class="text-note text-success-text">{mt.settled}</div>
						{/if}
					</dl>
				{/if}
			</section>
			{#if showMap}
				<div
					class="-mx-1 -mt-1 -mb-px min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pt-1 pb-px max-lg:hidden"
				>
					{@render stops()}
				</div>
			{/if}
		</div>

		<div class="flex min-w-0 flex-col gap-4 lg:order-1">
			{#if showMap}
				<section
					class="flex flex-col rounded-xl border bg-card p-4 shadow-xs lg:flex-1"
					aria-label={mt.map}
				>
					<TripMap
						{trip}
						class="h-80 lg:grid lg:h-auto lg:min-h-80 lg:flex-1"
						onDone={manage ? updated : undefined}
						total={left.length > 1}
					/>
				</section>
				<div class="lg:hidden">{@render stops()}</div>
			{:else}
				{@render stops()}
			{/if}
			<section class="rounded-xl border bg-card p-4 shadow-xs">
				<dl class="grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
					{#each facts as [label, value] (label)}
						<div class="min-w-0">
							<dt class="text-note text-muted-foreground">{label}</dt>
							<dd class="text-base wrap-break-word tabular-nums">{value}</dd>
						</div>
					{/each}
				</dl>
				{#if trip.notes}
					<p class="mt-4 border-t pt-4 text-base wrap-break-word">
						<span class="block text-note text-muted-foreground">{mt.notes}</span>{trip.notes}
					</p>
				{/if}
			</section>
		</div>
	</div>

	<ConfirmDialog
		bind:open={askOpen}
		title={asking === 'start' ? mt.startTitle : mt.cancelTitle}
		text={asking === 'start' ? mt.startText : mt.cancelText}
		action={asking === 'start' ? mt.start : mt.cancel}
		busy={step.isPending}
		onConfirm={() => step.mutate(asking)}
	/>
	<DepositDialog bind:open={depositOpen} {trip} onDone={updated} />
{/if}
