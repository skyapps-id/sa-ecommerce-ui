<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder, Driver } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		/** Also after a refusal: the order may have changed meanwhile. */
		onDone: () => void;
	}
	let { open = $bindable(), order, onDone }: Props = $props();
	const m = $derived(t());
	const md = $derived(m.delivery);
	const ma = $derived(md.assign);
	const queryClient = useQueryClient();

	/** "trip:<id>" joins that trip, "driver:<id>" makes a new one. */
	let choice = $state('');
	$effect(() => {
		if (open) choice = '';
	});

	const tripsQ = createQuery(() => ({
		queryKey: ['trips', 'joinable'],
		queryFn: () => api.admin.delivery.list({ status: ['assigned'], limit: 100 }),
		enabled: open,
		staleTime: 0
	}));
	const driversQ = createQuery(() => ({
		queryKey: ['drivers'],
		queryFn: () => api.admin.delivery.drivers.list(),
		enabled: open,
		staleTime: 0
	}));
	/** Only drivers of the branch the order ships from. */
	const here = (x: { branch_id: string }) => !order.branch || x.branch_id === order.branch.id;
	const trips = $derived((tripsQ.data?.list ?? []).filter((x) => x.driver.is_active && here(x)));
	const drivers = $derived((driversQ.data ?? []).filter((d) => d.is_active && here(d)));
	const trip = $derived(trips.find((x) => choice === `trip:${x.id}`));
	const driver = $derived(drivers.find((d) => choice === `driver:${d.id}`));
	const failed = $derived(tripsQ.error ?? driversQ.error);

	const vehicle = (d: Driver) =>
		[md.drivers.vehicles[d.vehicle], d.plate_no].filter(Boolean).join(' · ');

	const save = createMutation(() => ({
		mutationFn: () =>
			trip
				? api.admin.delivery.addOrder(trip.id, order.order_no)
				: api.admin.delivery.create({
						driver_id: driver?.id ?? '',
						notes: '',
						order_nos: [order.order_no]
					}),
		onSuccess: (x) => {
			toast.success(ma.done(x.driver.name, x.number));
			open = false;
		},
		onError: (e) => {
			choice = '';
			toast.error(errorMessage(e));
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: ['trips'] });
			void queryClient.invalidateQueries({ queryKey: ['drivers'] });
			onDone();
		}
	}));
</script>

{#snippet option(value: string, title: string, detail: string, badge: string, busy: boolean)}
	<label
		class="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
	>
		<input
			type="radio"
			name="assign-to"
			{value}
			bind:group={choice}
			class="size-4 shrink-0 accent-primary"
		/>
		<span class="min-w-0 flex-1">
			<span class="block truncate text-sm font-medium">{title}</span>
			<span class="block truncate text-xs text-muted-foreground">{detail}</span>
		</span>
		<Badge variant={busy ? 'warning' : 'success'}>{badge}</Badge>
	</label>
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form
			class="min-w-0 space-y-4"
			onsubmit={(e) => {
				e.preventDefault();
				if ((trip || driver) && !save.isPending) save.mutate();
			}}
		>
			<Dialog.Header>
				<Dialog.Title>{ma.title}</Dialog.Title>
				<Dialog.Description>{ma.text}</Dialog.Description>
			</Dialog.Header>

			{#if failed}
				<p class="text-sm text-destructive" role="alert">{errorMessage(failed)}</p>
			{:else if tripsQ.isPending || driversQ.isPending}
				<div class="space-y-2">
					{#each { length: 3 }, i (i)}<Skeleton class="h-14 w-full" />{/each}
				</div>
			{:else if drivers.length === 0}
				<p class="text-sm text-destructive">
					{md.form.noDrivers}
					<a href="/drivers" class="font-medium underline">{md.form.addDriver}</a>
				</p>
			{:else}
				<div class="max-h-[55vh] space-y-4 overflow-y-auto p-0.5">
					{#if trips.length}
						<fieldset class="min-w-0 space-y-2">
							<legend class="mb-2 text-sm font-semibold">{ma.join}</legend>
							{#each trips as x (x.id)}
								{@render option(
									`trip:${x.id}`,
									x.driver.name,
									`${x.number} · ${vehicle(x.driver)}`,
									ma.stops(x.stop_count),
									true
								)}
							{/each}
						</fieldset>
					{/if}
					<fieldset class="min-w-0 space-y-2">
						<legend class="mb-2 text-sm font-semibold">{ma.fresh}</legend>
						{#each drivers as d (d.id)}
							{@render option(
								`driver:${d.id}`,
								d.name,
								vehicle(d),
								d.open_trips ? md.form.openTrips(d.open_trips) : md.form.free,
								d.open_trips > 0
							)}
						{/each}
					</fieldset>
				</div>
			{/if}

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={!(trip || driver) || save.isPending}>
					{save.isPending
						? m.common.saving
						: trip
							? ma.joinTo(trip.number)
							: driver
								? md.form.saveFor(driver.name)
								: md.form.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
