<script lang="ts">
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import type * as MapLibre from 'maplibre-gl';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		address: NonNullable<AdminOrder['address']>;
		latitude: number;
		longitude: number;
	}

	let { open = $bindable(), address, latitude, longitude }: Props = $props();

	const m = $derived(t().orders);
	const pin = $derived(t().map);

	let el = $state<HTMLDivElement | null>(null);
	let loading = $state(true);
	let failed = $state(false);

	// The map lives as long as the open dialog's box does.
	$effect(() => {
		if (!el) return;
		const container = el;
		const at: [number, number] = [longitude, latitude];
		let map: MapLibre.Map | null = null;
		let closed = false;
		loading = true;
		failed = false;

		async function show() {
			try {
				// MapLibre is large: load it only when the map is wanted.
				const [lib, worker] = await Promise.all([
					import('maplibre-gl'),
					// The worker is its own file; Vite's bundled copy cannot find it alone.
					import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
					import('maplibre-gl/dist/maplibre-gl.css')
				]);
				if (closed) return;
				lib.setWorkerUrl(worker.default);
				map = new lib.Map({
					container,
					style: PUBLIC_MAP_STYLE_URL,
					center: at,
					zoom: 16,
					attributionControl: { compact: true },
					pitchWithRotate: false,
					dragRotate: false
				});
				map.touchZoomRotate.disableRotation();
				map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
				const wrap = document.createElement('span');
				wrap.className = 'map-pin-wrap';
				wrap.innerHTML = '<span class="map-pin" aria-hidden="true"></span>';
				new lib.Marker({ element: wrap, anchor: 'bottom' }).setLngLat(at).addTo(map);
				map.once('load', () => {
					loading = false;
					failed = false;
				});
				// One missing tile later on is no reason to give up on the map.
				map.on('error', () => {
					if (loading) failed = true;
					loading = false;
				});
			} catch {
				loading = false;
				failed = true;
			}
		}
		show();

		return () => {
			closed = true;
			map?.remove();
		};
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="gap-4 sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>{m.mapTitle}</Dialog.Title>
			<Dialog.Description>
				<span class="font-medium text-foreground">{address.recipient_name}</span> ·
				{address.address_line}, {address.village}, {address.district}, {address.city}
				{address.postal_code}
			</Dialog.Description>
		</Dialog.Header>
		<div class="relative">
			<div
				bind:this={el}
				class="relative isolate z-0 h-80 w-full overflow-hidden rounded-lg border bg-muted sm:h-96"
				role="application"
				aria-label={m.mapTitle}
			></div>
			{#if loading}
				<p
					class="pointer-events-none absolute inset-0 grid place-items-center text-muted-foreground"
					role="status"
				>
					{pin.pinLoading}
				</p>
			{/if}
		</div>
		{#if failed}<p class="text-destructive" role="alert">{pin.pinLoadFailed}</p>{/if}
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p class="font-mono text-xs text-muted-foreground">
				{latitude.toFixed(6)}, {longitude.toFixed(6)}
			</p>
			<Button
				variant="outline"
				href="https://www.openstreetmap.org/?mlat={latitude}&mlon={longitude}#map=18/{latitude}/{longitude}"
				target="_blank"
				rel="noopener"
			>
				<ExternalLinkIcon aria-hidden="true" />{m.openInOsm}
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
