<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import BanIcon from '@lucide/svelte/icons/ban';
	import FlagIcon from '@lucide/svelte/icons/flag';
	import HandCoinsIcon from '@lucide/svelte/icons/hand-coins';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { Trip } from '@sa-ecommerce/api';
	import { page } from '$app/state';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import ConfirmDialog from '#lib/components/delivery/ConfirmDialog.svelte';
	import DepositDialog from '#lib/components/delivery/DepositDialog.svelte';
	import StopCard from '#lib/components/delivery/StopCard.svelte';
	import TripMap from '#lib/components/delivery/TripMap.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { canFinish, tripVariant } from '#lib/delivery.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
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
	const hasPin = $derived(!!trip?.stops.some((s) => s.order.address?.latitude != null));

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

	<div class="flex flex-wrap items-center gap-2" aria-live="polite">
		<Badge variant={tripVariant(trip.status)}>{md.status[trip.status]}</Badge>
		<span class="text-sm text-muted-foreground">
			{md.delivered(trip.delivered_count, trip.stop_count)}{trip.failed_count
				? ` · ${md.failedN(trip.failed_count)}`
				: ''}
		</span>
	</div>

	{#if hasPin || trip.status === 'assigned' || trip.status === 'on_road'}
		<Card.Root>
			<Card.Header>
				<Card.Title>{mt.map}</Card.Title>
				{#if trip.status === 'on_road'}
					<Card.Description>
						{trip.position
							? mt.positionAt(formatDateTime(trip.position.updated_at, locale.current))
							: mt.noPosition}
					</Card.Description>
				{/if}
			</Card.Header>
			<Card.Content>
				<TripMap {trip} class="h-80 lg:h-96" onDone={manage ? updated : undefined} />
			</Card.Content>
		</Card.Root>
	{/if}

	<div class="grid items-start gap-4 lg:grid-cols-3">
		<section class="space-y-3 lg:col-span-2" aria-label={mt.stops}>
			{#each trip.stops as s (s.id)}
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

		<div class="space-y-4">
			<Card.Root>
				<Card.Header>
					<Card.Title>{trip.driver.name}</Card.Title>
					<Card.Description>
						<a href="tel:{trip.driver.phone}" class="hover:underline">{trip.driver.phone}</a>
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<dl class="space-y-1.5 text-sm">
						{#each [[mt.vehicle, [md.drivers.vehicles[trip.driver.vehicle], trip.driver.plate_no]
									.filter(Boolean)
									.join(' · ')], [mt.created, formatDateTime(trip.created_at, locale.current)], [mt.startedAt, trip.started_at ? formatDateTime(trip.started_at, locale.current) : ''], [mt.finishedAt, trip.finished_at && trip.status === 'done' ? formatDateTime(trip.finished_at, locale.current) : ''], [mt.notes, trip.notes]] as [label, value] (label)}
							{#if value}
								<div class="flex justify-between gap-4">
									<dt class="shrink-0 text-muted-foreground">{label}</dt>
									<dd class="min-w-0 text-right wrap-break-word">{value}</dd>
								</div>
							{/if}
						{/each}
					</dl>
				</Card.Content>
			</Card.Root>

			{#if Number(trip.cash_collected) > 0}
				<Card.Root>
					<Card.Header><Card.Title>{mt.cash}</Card.Title></Card.Header>
					<Card.Content>
						<dl class="space-y-1.5 text-sm">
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
								<p class="text-success-text">{mt.settled}</p>
							{/if}
						</dl>
					</Card.Content>
				</Card.Root>
			{/if}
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
