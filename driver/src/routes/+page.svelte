<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PackageIcon from '@lucide/svelte/icons/package';
	import PackageCheckIcon from '@lucide/svelte/icons/package-check';
	import ReceiptIcon from '@lucide/svelte/icons/receipt';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import type { Trip } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import AccountMenu from '#lib/components/AccountMenu.svelte';
	import WeekChart from '#lib/components/WeekChart.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import { distanceText, minutesOf, stopsLeft, tripVariant } from '@sa-ecommerce/ui/delivery.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { session } from '@sa-ecommerce/ui/session.svelte.js';
	import { tripRouteQuery } from '@sa-ecommerce/ui/trip-route.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const mv = $derived(md.drive);

	const openQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'open'],
		queryFn: () => api.admin.delivery.mine({ status: ['on_road', 'assigned'], limit: 50 }),
		refetchInterval: 10_000,
		refetchOnWindowFocus: true
	}));
	const doneQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'done'],
		queryFn: () => api.admin.delivery.mine({ status: ['done'], limit: 10 })
	}));
	// The one under way first.
	const open = $derived(
		[...(openQ.data?.list ?? [])].sort(
			(a, b) => Number(b.status === 'on_road') - Number(a.status === 'on_road')
		)
	);
	const current = $derived(open[0]);
	const currentQ = createQuery(() => ({
		queryKey: ['trips', 'detail', current?.id],
		queryFn: () => api.admin.delivery.get(current.id),
		enabled: !!current,
		refetchInterval: 10_000
	}));
	const next = $derived(stopsLeft(currentQ.data?.stops ?? [])[0]);
	const routeQ = tripRouteQuery(() => currentQ.data);
	const leg = $derived(routeQ.data?.legs.find((l) => l.stop_id === next?.id));

	const sumQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'summary'],
		queryFn: () => api.admin.delivery.mySummary(),
		refetchInterval: 20_000,
		refetchOnWindowFocus: true
	}));
	const sum = $derived(sumQ.data);
	const tiles = $derived.by(() => {
		if (!sum) return [];
		const today = sum.days.at(-1);
		const holds = Number(sum.cash_held) > 0;
		const ms = mv.stats;
		return [
			{
				Icon: PackageCheckIcon,
				label: ms.arrivedToday,
				value: String(today?.delivered ?? 0),
				help: today?.failed ? md.failedN(today.failed) : ms.noneFailed,
				warn: !!today?.failed
			},
			{
				Icon: MapPinIcon,
				label: ms.remaining,
				value: String(sum.remaining),
				help: ms.remainingHelp,
				warn: false
			},
			{
				Icon: ReceiptIcon,
				label: ms.toCollect,
				value: formatRupiah(sum.to_collect),
				help: ms.toCollectHelp,
				warn: false
			},
			{
				Icon: WalletIcon,
				label: ms.held,
				value: formatRupiah(sum.cash_held),
				help: holds ? ms.heldHelp : ms.heldNone,
				warn: holds
			}
		];
	});
	const done = $derived(doneQ.data?.list ?? []);
</script>

<svelte:head><title>{mv.title}{brand.name ? ` | ${brand.name}` : ''}</title></svelte:head>

{#snippet card(r: Trip)}
	<a
		href="/trips/{r.id}"
		class="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-xs active:bg-muted/50"
	>
		<span class="min-w-0 flex-1">
			<span class="flex items-center gap-2">
				<span class="font-semibold">{mv.stopsN(r.stop_count)}</span>
				<Badge variant={tripVariant(r.status)}>{md.status[r.status]}</Badge>
			</span>
			<span class="mt-0.5 block text-note text-muted-foreground">
				{formatDateTime(r.created_at, locale.current)}
			</span>
			{#if r.status !== 'assigned'}
				<span class="mt-0.5 block text-note">
					{md.delivered(r.delivered_count, r.stop_count)}{r.failed_count
						? ` · ${md.failedN(r.failed_count)}`
						: ''}
				</span>
			{/if}
			{#if r.notes}
				<span class="mt-1 block text-note wrap-break-word italic">{r.notes}</span>
			{/if}
			{#if Number(r.cash_held) > 0}
				<span class="mt-1 block text-note font-medium text-warning-text">
					{md.detail.held}: {formatRupiah(r.cash_held)}
				</span>
			{/if}
		</span>
		<ChevronRightIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
	</a>
{/snippet}

<div class="flex items-center justify-between gap-3">
	<div class="min-w-0">
		<p class="text-note text-muted-foreground">
			{new Intl.DateTimeFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', {
				weekday: 'long',
				day: 'numeric',
				month: 'long',
				timeZone: 'Asia/Jakarta'
			}).format(new Date())}
		</p>
		<h1 class="text-base font-semibold wrap-break-word">{mv.hello(session.admin?.name ?? '')}</h1>
	</div>
	<AccountMenu />
</div>

{#if openQ.isPending}
	<Skeleton class="h-56 w-full rounded-2xl" />
{:else if openQ.isError}
	<div class="rounded-xl border bg-card py-8 text-center">
		<p class="text-destructive">{errorMessage(openQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => openQ.refetch()}>{m.common.retry}</Button>
	</div>
{:else if current}
	<section
		class="space-y-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm"
		aria-labelledby="now-title"
	>
		<div>
			<div class="flex items-center justify-between gap-3 text-note">
				<span class="font-medium">{current.status === 'on_road' ? mv.now : mv.newTrip}</span>
				<span class="tabular-nums">
					{current.status === 'on_road'
						? md.delivered(current.delivered_count, current.stop_count)
						: mv.stopsN(current.stop_count)}
				</span>
			</div>
			{#if current.status === 'on_road'}
				<div class="mt-2 flex gap-1" aria-hidden="true">
					{#each { length: current.stop_count }, i (i)}
						<span
							class="h-1.5 flex-1 rounded-full bg-primary-foreground {i <
							current.delivered_count + current.failed_count
								? ''
								: 'opacity-30'}"
						></span>
					{/each}
				</div>
			{/if}
		</div>
		{#if next}
			<div>
				{#if leg}
					<p class="text-title font-bold tracking-tight tabular-nums">
						{routeQ.data?.from_store
							? mv.minutesFromStore(minutesOf(leg.duration))
							: mv.minutes(minutesOf(leg.duration))}
					</p>
					<p class="mt-1 text-note tabular-nums opacity-90">
						{distanceText(leg.distance, locale.current)} · {md.detail.estimate}
					</p>
				{/if}
				<p class="text-note opacity-90 {leg ? 'mt-4' : ''}">
					{current.status === 'on_road' ? mv.nextStop : mv.firstStop}
				</p>
				<h2 id="now-title" class="text-base font-semibold wrap-break-word">
					{next.order.address?.recipient_name ?? next.order.contact_name}
				</h2>
				{#if next.order.address}
					<p class="text-base wrap-break-word opacity-90">
						{next.order.address.address_line}, {next.order.address.district}
					</p>
				{/if}
				{#if Number(next.order.cod_due) > 0}
					<p class="mt-3 flex items-baseline justify-between border-t border-current/25 pt-3">
						<span class="text-note">{mv.collect}</span>
						<span class="text-base font-bold tabular-nums">{formatRupiah(next.order.cod_due)}</span>
					</p>
				{/if}
			</div>
		{:else}
			<h2 id="now-title" class="text-base font-semibold">
				{currentQ.data ? mv.allVisited : current.number}
			</h2>
		{/if}
		{#if current.notes}
			<p class="text-note wrap-break-word italic opacity-90">{current.notes}</p>
		{/if}
	</section>
{:else}
	<div class="flex items-center gap-4 rounded-2xl border border-dashed p-5">
		<span class="grid size-12 shrink-0 place-items-center rounded-full bg-muted">
			<PackageIcon class="size-6 text-muted-foreground" aria-hidden="true" />
		</span>
		<div>
			<p class="font-medium">{mv.empty}</p>
			<p class="mt-0.5 text-note text-muted-foreground">{mv.emptyHelp}</p>
		</div>
	</div>
{/if}

{#if sumQ.isPending}
	<Skeleton class="h-52 w-full rounded-xl" />
{:else if sum}
	<dl class="grid grid-cols-2 gap-3">
		{#each tiles as x (x.label)}
			<div class="rounded-xl border bg-card p-4 shadow-xs">
				<dt class="flex items-center gap-2 text-note text-muted-foreground">
					<x.Icon class="size-4 shrink-0" aria-hidden="true" />{x.label}
				</dt>
				<dd class="mt-2 text-base font-bold tabular-nums">{x.value}</dd>
				<dd class="mt-0.5 text-note {x.warn ? 'text-warning-text' : 'text-muted-foreground'}">
					{x.help}
				</dd>
			</div>
		{/each}
	</dl>
	<WeekChart days={sum.days} />
{/if}

{#if open.length > 1}
	<section class="space-y-4">
		<h2 class="text-base font-semibold">{mv.others}</h2>
		{#each open.slice(1) as r (r.id)}{@render card(r)}{/each}
	</section>
{/if}

{#if done.length}
	<section class="space-y-4">
		<h2 class="text-base font-semibold">{mv.history}</h2>
		<ul class="divide-y rounded-xl border bg-card shadow-xs">
			{#each done as r (r.id)}
				<li>
					<a
						href="/trips/{r.id}"
						class="flex items-center gap-3 px-4 py-3 text-note outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring active:bg-muted/50"
					>
						<span class="min-w-0 flex-1">
							<span class="block font-medium">{formatDateTime(r.created_at, locale.current)}</span>
							<span class="block text-muted-foreground tabular-nums">
								{md.delivered(r.delivered_count, r.stop_count)}
								{#if r.failed_count}
									· <span class="text-destructive">{md.failedN(r.failed_count)}</span>
								{/if}
							</span>
							{#if Number(r.cash_held) > 0}
								<span class="block font-medium text-warning-text">
									{md.detail.held}: {formatRupiah(r.cash_held)}
								</span>
							{/if}
						</span>
						<ChevronRightIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if current}
	<!-- The one thing to do now, at the thumb; with room for it under the page. -->
	<div class="h-20" aria-hidden="true"></div>
	<div
		class="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur"
	>
		<Button href="/trips/{current.id}" class="mx-auto flex h-12 w-full max-w-lg text-base">
			{current.status === 'on_road' ? mv.continue : mv.seeTrip}
			<ArrowRightIcon aria-hidden="true" />
		</Button>
	</div>
{/if}
