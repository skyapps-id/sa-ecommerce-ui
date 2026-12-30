<script lang="ts">
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import MapPicker from '#lib/components/settings/MapPicker.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		trip: Trip;
		stop: TripStop;
		onDone: (t: Trip) => void;
	}
	let { open = $bindable(), trip, stop, onDone }: Props = $props();
	const m = $derived(t());
	const mp = $derived(m.delivery.pin);
	const a = $derived(stop.order.address);

	let latitude = $state<number | null>(null);
	let longitude = $state<number | null>(null);

	// The map starts in the middle of the address's city.
	const cityQ = createQuery(() => ({
		queryKey: ['regions', 'city', a?.province, a?.city],
		queryFn: async (): Promise<[number, number] | null> => {
			const provinces = (await api.regions.provinces()).list;
			const code = provinces.find((r) => r.name === a?.province)?.code;
			if (!code) return null;
			const c = (await api.regions.children(code)).list.find((r) => r.name === a?.city);
			return c?.latitude != null && c.longitude != null ? [c.latitude, c.longitude] : null;
		},
		enabled: open && !!a,
		staleTime: Infinity
	}));
	const start = $derived(cityQ.data ?? null);
	/** Still where the map put it by itself. */
	const untouched = $derived(
		latitude == null ||
			longitude == null ||
			(!!start && Math.abs(latitude - start[0]) < 1e-5 && Math.abs(longitude - start[1]) < 1e-5)
	);

	$effect(() => {
		if (open) latitude = longitude = null;
	});

	const save = createMutation(() => ({
		mutationFn: () =>
			api.admin.delivery.pin(trip.id, stop.id, { latitude: latitude!, longitude: longitude! }),
		onSuccess: (x) => {
			toast.success(mp.saved);
			open = false;
			onDone(x);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>{mp.title}</Dialog.Title>
			<Dialog.Description>
				{#if a}{a.recipient_name}: {a.address_line}, {a.village}, {a.district}{/if}
			</Dialog.Description>
		</Dialog.Header>
		{#if cityQ.isLoading}
			<Skeleton class="h-72 w-full rounded-lg" />
		{:else}
			<MapPicker
				id="stop-pin"
				bind:latitude
				bind:longitude
				center={start}
				startOpen
				label={mp.label}
				hint={mp.hint}
			/>
		{/if}
		<Dialog.Footer>
			<Button variant="outline" class="max-sm:h-11" onclick={() => (open = false)}>
				{m.common.cancel}
			</Button>
			<Button
				class="max-sm:h-11"
				disabled={untouched || save.isPending}
				onclick={() => save.mutate()}
			>
				{save.isPending ? m.common.saving : mp.save}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
