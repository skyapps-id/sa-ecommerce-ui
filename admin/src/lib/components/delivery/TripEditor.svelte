<script lang="ts">
	import {
		createMutation,
		createQuery,
		keepPreviousData,
		useQueryClient
	} from '@tanstack/svelte-query';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import CheckIcon from '@lucide/svelte/icons/check';
	import SearchIcon from '@lucide/svelte/icons/search';
	import XIcon from '@lucide/svelte/icons/x';
	import type { Trip, TripOrder } from '@sa-ecommerce/api';
	import { goto } from '$app/navigation';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, apiIn, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { move, sumOf } from '@sa-ecommerce/ui/delivery.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		/** The trip to change; without one a new trip is made. */
		trip?: Trip;
	}
	let { trip }: Props = $props();
	const m = $derived(t());
	const md = $derived(m.delivery);
	const mf = $derived(md.form);
	const queryClient = useQueryClient();
	const branches = useBranches();

	let driverId = $state(untrack(() => trip?.driver.id ?? ''));
	let notes = $state(untrack(() => trip?.notes ?? ''));
	let picked = $state('');
	/** A trip carries the orders and has a driver of one branch only. */
	const from = $derived(trip?.branch_id || picked || branches.current);
	function pickBranch(v: string) {
		if (v === from) return;
		picked = v;
		driverId = '';
		chosen = [];
	}
	let chosen = $state<TripOrder[]>(untrack(() => trip?.stops.map((s) => s.order) ?? []));

	let searchInput = $state('');
	let search = $state('');
	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => (search = value), 300);
		return () => clearTimeout(timer);
	});

	const driversQ = createQuery(() => ({
		queryKey: ['drivers', { branch: '' }],
		queryFn: () => apiIn('').admin.delivery.drivers.list()
	}));
	const drivers = $derived(
		(driversQ.data ?? []).filter(
			(d) => (d.is_active || d.id === trip?.driver.id) && d.branch_id === from
		)
	);
	const readyQ = createQuery(() => ({
		queryKey: ['trips', 'ready', search, from],
		queryFn: () => api.admin.delivery.readyOrders(search, from),
		enabled: !!from,
		placeholderData: keepPreviousData
	}));
	// What is on this trip already stays in the list, so it can be put back.
	const ready = $derived.by(() => {
		const list = readyQ.data?.list ?? [];
		const own = search ? [] : (trip?.stops.map((s) => s.order) ?? []);
		return [...own, ...list.filter((o) => !own.some((x) => x.order_no === o.order_no))];
	});
	const pickedNos = $derived(new Set(chosen.map((o) => o.order_no)));
	const allPicked = $derived(ready.length > 0 && ready.every((o) => pickedNos.has(o.order_no)));

	function toggle(o: TripOrder, on: boolean) {
		if (on === pickedNos.has(o.order_no)) return;
		chosen = on ? [...chosen, o] : chosen.filter((x) => x.order_no !== o.order_no);
	}
	function toggleAll(on: boolean) {
		const seen = new Set(ready.map((o) => o.order_no));
		chosen = on
			? [...chosen, ...ready.filter((o) => !pickedNos.has(o.order_no))]
			: chosen.filter((o) => !seen.has(o.order_no));
	}

	const kg = (g: number) =>
		`${new Intl.NumberFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', { maximumFractionDigits: 2 }).format(g / 1000)} kg`;
	const area = (o: TripOrder) =>
		[o.address?.district, o.address?.city].filter(Boolean).join(', ') || '-';
	const collect = $derived(sumOf(chosen, 'cod_due'));
	const driver = $derived(drivers.find((d) => d.id === driverId));
	/** What still has to be done before the button works. */
	const missing = $derived(
		!driverId && !chosen.length
			? mf.missingBoth
			: !driverId
				? mf.missingDriver
				: !chosen.length
					? mf.missingOrders
					: ''
	);

	const save = createMutation(() => ({
		mutationFn: () => {
			const input = {
				driver_id: driverId,
				notes: notes.trim(),
				order_nos: chosen.map((o) => o.order_no)
			};
			return trip ? api.admin.delivery.update(trip.id, input) : api.admin.delivery.create(input);
		},
		onSuccess: (x) => {
			toast.success(mf.saved);
			queryClient.setQueryData(['trips', 'detail', x.id], x);
			void queryClient.invalidateQueries({ queryKey: ['trips'] });
			void queryClient.invalidateQueries({ queryKey: ['drivers'] });
			void queryClient.invalidateQueries({ queryKey: ['orders'] });
			void goto(`/delivery-trips/${x.id}`);
		},
		onError: (e) => {
			toast.error(errorMessage(e));
			void readyQ.refetch();
		}
	}));
</script>

<PageHeader
	title={trip ? md.editTitle(trip.number) : md.newTitle}
	back={{ href: trip ? `/delivery-trips/${trip.id}` : '/delivery-trips', label: md.back }}
/>

{#snippet step(n: number, id: string, title: string, help: string, done: boolean)}
	<div class="flex items-start gap-3">
		<span
			class="grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums {done
				? 'bg-success text-white'
				: 'bg-primary text-primary-foreground'}"
			aria-hidden="true"
		>
			{#if done}<CheckIcon class="size-4" />{:else}{n}{/if}
		</span>
		<div class="min-w-0">
			<h2 {id} class="leading-7 font-semibold">{title}</h2>
			<p class="text-sm text-muted-foreground">{help}</p>
		</div>
	</div>
{/snippet}

<form
	class="space-y-4"
	onsubmit={(e) => {
		e.preventDefault();
		if (driverId && chosen.length) save.mutate();
	}}
>
	<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-labelledby="driver-title">
		{@render step(1, 'driver-title', mf.stepDriver, mf.stepDriverHelp, !!driverId)}
		<BranchSelect
			id="trip-branch"
			bind:value={() => from, pickBranch}
			disabled={!!trip}
			class="sm:max-w-xs"
		/>
		{#if driversQ.isPending}
			<Skeleton class="h-16 w-full" />
		{:else if driversQ.isError}
			<p class="text-sm text-destructive">{errorMessage(driversQ.error)}</p>
		{:else if drivers.length === 0}
			<p class="text-sm text-destructive">
				{mf.noDrivers}
				<a href="/drivers" class="font-medium underline">{mf.addDriver}</a>
			</p>
		{:else}
			<div
				class="grid max-h-60 gap-2 overflow-y-auto p-0.5 sm:grid-cols-2 xl:grid-cols-3"
				role="radiogroup"
				aria-labelledby="driver-title"
			>
				{#each drivers as d (d.id)}
					<label
						class="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
					>
						<input
							type="radio"
							name="trip-driver"
							value={d.id}
							bind:group={driverId}
							class="size-4 shrink-0 accent-primary"
						/>
						<span class="min-w-0 flex-1">
							<span class="block truncate text-sm font-medium">{d.name}</span>
							<span class="block truncate text-xs text-muted-foreground">
								{[md.drivers.vehicles[d.vehicle], d.plate_no].filter(Boolean).join(' · ')}
							</span>
						</span>
						<Badge variant={d.open_trips ? 'warning' : 'success'}>
							{d.open_trips ? mf.openTrips(d.open_trips) : mf.free}
						</Badge>
					</label>
				{/each}
			</div>
		{/if}
	</section>

	<div class="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
		<section class="rounded-xl border bg-card shadow-xs" aria-labelledby="ready-title">
			<header class="space-y-3 border-b p-4">
				{@render step(2, 'ready-title', mf.stepOrders, mf.stepOrdersHelp, chosen.length > 0)}
				<div class="relative">
					<label for="ready-search" class="sr-only">{mf.search}</label>
					<SearchIcon
						class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						id="ready-search"
						type="search"
						bind:value={searchInput}
						placeholder={mf.search}
						class="pl-8"
						onkeydown={(e) => e.key === 'Enter' && e.preventDefault()}
					/>
				</div>
				{#if ready.length > 1}
					<label class="flex w-fit cursor-pointer items-center gap-3 text-sm font-medium">
						<input
							type="checkbox"
							class="size-4 accent-primary"
							checked={allPicked}
							onchange={(e) => toggleAll(e.currentTarget.checked)}
						/>
						{mf.pickAll}
					</label>
				{/if}
			</header>
			{#if readyQ.isPending}
				<div class="space-y-3 p-4">
					{#each { length: 3 }, i (i)}<Skeleton class="h-14 w-full" />{/each}
				</div>
			{:else if readyQ.isError}
				<p class="p-8 text-center text-destructive">{errorMessage(readyQ.error)}</p>
			{:else if ready.length === 0}
				<div class="p-8 text-center">
					<p class="font-medium">{mf.empty}</p>
					{#if !search}<p class="mt-1 text-sm text-muted-foreground">{mf.emptyHelp}</p>{/if}
				</div>
			{:else}
				<ul class="max-h-128 divide-y overflow-y-auto">
					{#each ready as o (o.order_no)}
						<li>
							<label
								class="flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50 has-checked:bg-primary/5"
							>
								<input
									type="checkbox"
									class="mt-1 size-4 shrink-0 accent-primary"
									checked={pickedNos.has(o.order_no)}
									onchange={(e) => toggle(o, e.currentTarget.checked)}
								/>
								<span class="min-w-0 flex-1">
									<span class="flex flex-wrap items-center gap-x-2">
										<span class="truncate font-medium">
											<span class="font-normal text-muted-foreground">{mf.recipient}</span>
											{o.address?.recipient_name ?? o.contact_name}
										</span>
										{#if o.failed_before}
											<Badge variant="destructive">{mf.failedBefore}</Badge>
										{/if}
									</span>
									<span class="block truncate text-sm text-muted-foreground">{area(o)}</span>
									<span class="block text-xs text-muted-foreground">
										<span class="font-mono">{o.order_no}</span> ·
										{formatDateTime(o.created_at, locale.current)}
									</span>
								</span>
								<span class="shrink-0 text-right text-sm">
									{#if Number(o.cod_due) > 0}
										<span
											class="block font-semibold whitespace-nowrap text-warning-text tabular-nums"
										>
											{mf.toCollect(formatRupiah(o.cod_due))}
										</span>
									{/if}
									<span class="block text-xs text-muted-foreground tabular-nums">
										{kg(o.total_weight_gram)}
									</span>
								</span>
							</label>
						</li>
					{/each}
				</ul>
				{#if readyQ.data?.has_more}
					<p class="border-t px-4 py-3 text-xs text-muted-foreground">{mf.more}</p>
				{/if}
			{/if}
			{#if may('order.view')}
				<p class="border-t px-4 py-3 text-sm text-muted-foreground">
					{mf.notListed}
					<a
						href="/orders?status=PAID,CONFIRMED"
						class="font-medium whitespace-nowrap text-primary hover:underline"
					>
						{mf.toOrders}
					</a>
				</p>
			{/if}
		</section>

		<section
			class="rounded-xl border bg-card shadow-xs lg:sticky lg:top-20"
			aria-labelledby="chosen-title"
		>
			<header class="border-b p-4">
				{@render step(3, 'chosen-title', mf.stepRoute, mf.stepRouteHelp, false)}
			</header>
			{#if chosen.length === 0}
				<p class="p-8 text-center text-sm text-muted-foreground">{mf.chosenEmpty}</p>
			{:else}
				<ol class="max-h-96 divide-y overflow-y-auto">
					{#each chosen as o, i (o.order_no)}
						<li class="flex items-center gap-3 px-4 py-2.5">
							<span
								class="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary tabular-nums"
							>
								{i + 1}
							</span>
							<div class="min-w-0 flex-1">
								<p class="truncate text-sm font-medium">
									<span class="font-normal text-muted-foreground">{mf.recipient}</span>
									{o.address?.recipient_name ?? o.contact_name}
								</p>
								<p class="truncate text-xs text-muted-foreground">{area(o)}</p>
							</div>
							<div class="flex shrink-0">
								<Button
									variant="ghost"
									size="icon-sm"
									disabled={i === 0}
									aria-label={mf.up(o.order_no)}
									onclick={() => (chosen = move(chosen, i, -1))}
								>
									<ArrowUpIcon aria-hidden="true" />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									disabled={i === chosen.length - 1}
									aria-label={mf.down(o.order_no)}
									onclick={() => (chosen = move(chosen, i, 1))}
								>
									<ArrowDownIcon aria-hidden="true" />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={mf.remove(o.order_no)}
									onclick={() => toggle(o, false)}
								>
									<XIcon aria-hidden="true" />
								</Button>
							</div>
						</li>
					{/each}
				</ol>
			{/if}
			<footer class="space-y-3 border-t p-4">
				{#if chosen.length}
					<p class="flex flex-wrap justify-between gap-x-3 text-sm">
						<span class="text-muted-foreground">
							{mf.summary(chosen.length, kg(sumOf(chosen, 'total_weight_gram')))}
						</span>
						{#if collect > 0}
							<span class="font-semibold tabular-nums">
								{mf.toCollect(formatRupiah(String(collect)))}
							</span>
						{/if}
					</p>
				{/if}
				<div class="space-y-1.5">
					<Label for="trip-notes">{mf.notes}</Label>
					<Input
						id="trip-notes"
						bind:value={notes}
						maxlength={300}
						placeholder={mf.notesPlaceholder}
					/>
				</div>
				<Button
					type="submit"
					class="w-full"
					disabled={save.isPending || !driverId || chosen.length === 0}
				>
					{save.isPending
						? m.common.saving
						: trip
							? mf.saveChanges
							: driver
								? mf.saveFor(driver.name)
								: mf.save}
				</Button>
				<p class="text-center text-xs text-muted-foreground" aria-live="polite">
					{missing || mf.next(driver?.name ?? '')}
				</p>
			</footer>
		</section>
	</div>
</form>
