<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { onDestroy } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import FlagIcon from '@lucide/svelte/icons/flag';
	import LocateFixedIcon from '@lucide/svelte/icons/locate-fixed';
	import LocateOffIcon from '@lucide/svelte/icons/locate-off';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import type { Trip } from '@sa-ecommerce/api';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import ConfirmDialog from '#lib/components/delivery/ConfirmDialog.svelte';
	import StopCard from '#lib/components/delivery/StopCard.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { canFinish, tripVariant } from '#lib/delivery.js';
	import { DriverLocation } from '#lib/driver-location.svelte.js';
	import { formatRupiah } from '#lib/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';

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
	/** Where to go now comes first, then what is left, then what is done. */
	const rank = { heading: 0, pending: 1, failed: 2, delivered: 3 };
	const stops = $derived(
		[...(trip?.stops ?? [])].sort((a, b) => rank[a.status] - rank[b.status] || a.seq - b.seq)
	);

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
	<header class="space-y-2">
		<div class="flex items-center justify-between gap-3">
			<h1 class="font-mono text-lg font-bold">{trip.number}</h1>
			<Badge variant={tripVariant(trip.status)}>{md.status[trip.status]}</Badge>
		</div>
		<div
			class="flex h-2 overflow-hidden rounded-full bg-muted"
			role="img"
			aria-label={md.delivered(trip.delivered_count, trip.stop_count)}
		>
			<span
				class="bg-success"
				style:width="{(trip.delivered_count / Math.max(trip.stop_count, 1)) * 100}%"
			></span>
			<span
				class="bg-destructive"
				style:width="{(trip.failed_count / Math.max(trip.stop_count, 1)) * 100}%"
			></span>
		</div>
		<p class="flex flex-wrap justify-between gap-x-3 text-sm text-muted-foreground">
			<span>
				{md.delivered(trip.delivered_count, trip.stop_count)}{trip.failed_count
					? ` · ${md.failedN(trip.failed_count)}`
					: ''}
			</span>
			{#if Number(trip.cash_held) > 0}
				<span class="font-medium text-foreground tabular-nums">
					{md.cashHeld}: {formatRupiah(trip.cash_held)}
				</span>
			{/if}
		</p>
		{#if trip.notes}
			<p class="rounded-lg bg-muted/60 px-3 py-2 text-sm wrap-break-word">{trip.notes}</p>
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

	<div class="space-y-3">
		{#each stops as s (s.id)}
			<StopCard {trip} stop={s} onDone={updated} onStale={() => tripQ.refetch()} />
		{/each}
	</div>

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

	<ConfirmDialog
		bind:open={startOpen}
		title={md.detail.startTitle}
		text={md.detail.startText}
		action={md.detail.start}
		busy={step.isPending}
		onConfirm={() => step.mutate('start')}
	/>
{/if}
