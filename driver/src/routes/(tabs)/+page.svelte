<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PackageCheckIcon from '@lucide/svelte/icons/package-check';
	import ReceiptIcon from '@lucide/svelte/icons/receipt';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import TripRow from '#lib/components/TripRow.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import { distanceText, minutesOf, stopsLeft } from '@sa-ecommerce/ui/delivery.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { session } from '@sa-ecommerce/ui/session.svelte.js';
	import { tripRouteQuery } from '@sa-ecommerce/ui/trip-route.svelte.js';

	const m = $derived(own());
	const mc = $derived(t().common);
	const md = $derived(t().delivery);
	const mv = $derived(md.drive);

	const openQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'open'],
		queryFn: () => api.admin.delivery.mine({ status: ['on_road', 'assigned'], limit: 50 }),
		refetchInterval: 10_000,
		refetchOnWindowFocus: true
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
	const today = $derived(sum?.days.at(-1));
	const holds = $derived(Number(sum?.cash_held ?? 0) > 0);
	const lastQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'last'],
		queryFn: () => api.admin.delivery.mine({ limit: 1 })
	}));
	const vehicle = $derived((current ?? lastQ.data?.list[0])?.driver.vehicle);
</script>

<svelte:head><title>{mv.title}{brand.name ? ` | ${brand.name}` : ''}</title></svelte:head>

<header>
	<p class="text-note text-muted-foreground">
		{new Intl.DateTimeFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'Asia/Jakarta'
		}).format(new Date())}{sum?.branch ? ` · ${sum.branch}` : ''}
	</p>
	<h1 class="text-title font-bold tracking-tight wrap-break-word">
		{mv.hello(session.admin?.name ?? '')}
	</h1>
</header>

<div class="space-y-4 lg:grid lg:grid-cols-5 lg:gap-6 lg:space-y-0">
	<div class="space-y-4 lg:col-span-3">
		{#if openQ.isPending}
			<Skeleton class="h-96 w-full rounded-2xl" />
		{:else if openQ.isError}
			<div class="rounded-2xl border bg-card p-6 text-center" role="alert">
				<p class="text-base text-destructive">{errorMessage(openQ.error)}</p>
				<Button variant="outline" class="mt-4 h-12" onclick={() => openQ.refetch()}>
					{mc.retry}
				</Button>
			</div>
		{:else if current}
			<section
				class="rounded-2xl bg-primary p-4 text-white shadow-sm dark:bg-indigo-800"
				aria-labelledby="now-title"
			>
				<div class="flex items-center justify-between gap-3 text-note font-medium">
					<h2 id="now-title">{current.status === 'on_road' ? mv.now : mv.newTrip}</h2>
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
								class="h-1.5 flex-1 rounded-full bg-white {i <
								current.delivered_count + current.failed_count
									? ''
									: 'opacity-30'}"
							></span>
						{/each}
					</div>
				{/if}

				<div class="flex min-h-24 items-center justify-between gap-3 py-2">
					{#if next && leg}
						<div class="min-w-0">
							<p class="text-title font-bold tracking-tight tabular-nums">
								{m.way.minutes(minutesOf(leg.duration))}
							</p>
							<p class="mt-1 text-note tabular-nums">
								{(routeQ.data?.from_store ? m.way.fromStore : m.way.fromYou)(
									distanceText(leg.distance, locale.current)
								)}
							</p>
						</div>
					{:else if currentQ.data && !next}
						<p class="text-base font-semibold">{mv.allVisited}</p>
					{:else}
						<p class="text-base font-semibold tabular-nums">{current.number}</p>
					{/if}
					<Vehicle {vehicle} />
				</div>

				<div class="space-y-4 rounded-xl bg-card p-4 text-card-foreground">
					{#if next}
						<div>
							<p class="text-note text-muted-foreground">
								{current.status === 'on_road' ? mv.nextStop : mv.firstStop}
							</p>
							<p class="mt-0.5 text-base font-bold wrap-break-word">
								{next.order.address?.recipient_name ?? next.order.contact_name}
							</p>
							{#if next.order.address}
								<p class="text-base wrap-break-word">
									{next.order.address.address_line}, {next.order.address.district}
								</p>
							{/if}
						</div>
						{#if Number(next.order.cod_due) > 0}
							<p
								class="flex items-baseline justify-between gap-3 border-t pt-3 text-base text-warning-text"
							>
								<span class="font-medium">{mv.collect}</span>
								<span class="font-bold tabular-nums">{formatRupiah(next.order.cod_due)}</span>
							</p>
						{/if}
					{/if}
					<Button href="/trips/{current.id}" class="h-12 w-full">
						{current.status === 'on_road' ? mv.continue : mv.seeTrip}
						<ArrowRightIcon aria-hidden="true" />
					</Button>
				</div>
			</section>
		{:else}
			<section
				class="flex flex-col items-center rounded-2xl border bg-card px-6 py-10 text-center shadow-sm"
			>
				<Vehicle {vehicle} />
				<h2 class="mt-4 text-base font-bold">{mv.empty}</h2>
				<p class="mt-1 max-w-xs text-base text-muted-foreground">{mv.emptyHelp}</p>
			</section>
		{/if}

		{#if open.length > 1}
			<section class="overflow-hidden rounded-2xl border bg-card shadow-sm">
				<h2 class="border-b p-4 text-base font-semibold">{mv.others}</h2>
				<ul class="divide-y">
					{#each open.slice(1) as r (r.id)}<li><TripRow trip={r} /></li>{/each}
				</ul>
			</section>
		{/if}
	</div>

	{#if sumQ.isPending}
		<Skeleton class="h-64 w-full rounded-2xl lg:col-span-2" />
	{:else if sum}
		<section
			class="overflow-hidden rounded-2xl border bg-card shadow-sm lg:col-span-2 {open.length > 1
				? 'lg:self-start'
				: 'lg:flex lg:flex-col'}"
			aria-labelledby="today-title"
		>
			<h2 id="today-title" class="px-4 pt-4 text-base font-semibold">{m.home.today}</h2>
			<dl class="lg:flex lg:flex-1 lg:flex-col">
				<div class="grid grid-cols-2 divide-x py-4 lg:flex-1 lg:items-center">
					<div class="px-4">
						<dt class="flex items-center gap-2 text-note text-muted-foreground">
							<PackageCheckIcon class="size-4 text-success-text" aria-hidden="true" />
							{m.home.arrived}
						</dt>
						<dd class="mt-1 text-title font-bold tracking-tight tabular-nums">
							{today?.delivered ?? 0}
						</dd>
						{#if today?.failed}
							<dd class="text-note font-medium text-destructive">{md.failedN(today.failed)}</dd>
						{/if}
					</div>
					<div class="px-4">
						<dt class="flex items-center gap-2 text-note text-muted-foreground">
							<MapPinIcon class="size-4 text-primary" aria-hidden="true" />
							{m.home.left}
						</dt>
						<dd class="mt-1 text-title font-bold tracking-tight tabular-nums">{sum.remaining}</dd>
					</div>
				</div>
				<div class="flex items-center gap-3 border-t px-4 py-3 lg:py-5">
					<dt class="flex min-w-0 flex-1 items-center gap-3 text-base">
						<ReceiptIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
						{mv.stats.toCollect}
					</dt>
					<dd class="text-base font-bold tabular-nums">{formatRupiah(sum.to_collect)}</dd>
				</div>
				<div
					class="flex items-center gap-3 border-t px-4 py-3 lg:py-5 {holds
						? 'bg-warning/10 text-warning-text'
						: ''}"
				>
					<dt class="flex min-w-0 flex-1 items-center gap-3 text-base">
						<WalletIcon
							class="size-5 shrink-0 {holds ? '' : 'text-muted-foreground'}"
							aria-hidden="true"
						/>
						<span>
							{mv.stats.held}
							{#if holds}<span class="block text-note">{mv.stats.heldHelp}</span>{/if}
						</span>
					</dt>
					<dd class="text-base font-bold tabular-nums">{formatRupiah(sum.cash_held)}</dd>
				</div>
			</dl>
		</section>
	{/if}
</div>
