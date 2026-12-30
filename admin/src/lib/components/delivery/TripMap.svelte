<script lang="ts">
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import type { Trip } from '@sa-ecommerce/api';
	import type * as MapLibre from 'maplibre-gl';
	import { t } from '#lib/i18n/locale.svelte.js';

	let { trip }: { trip: Trip } = $props();
	const pin = $derived(t().shipping);
	const md = $derived(t().delivery.detail);

	let el = $state<HTMLDivElement | null>(null);
	let map = $state.raw<MapLibre.Map | null>(null);
	let lib: typeof MapLibre | null = null;
	let failed = $state(false);
	let markers: MapLibre.Marker[] = [];
	let driver: MapLibre.Marker | null = null;
	let fitted = false;

	const stops = $derived(
		trip.stops.filter((s) => s.order.address?.latitude != null && s.order.address.longitude != null)
	);

	$effect(() => {
		if (!el) return;
		const container = el;
		let closed = false;
		let made: MapLibre.Map | null = null;
		async function show() {
			try {
				const [ml, worker] = await Promise.all([
					import('maplibre-gl'),
					import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
					import('maplibre-gl/dist/maplibre-gl.css')
				]);
				if (closed) return;
				ml.setWorkerUrl(worker.default);
				lib = ml;
				made = new ml.Map({
					container,
					style: PUBLIC_MAP_STYLE_URL,
					center: [106.8, -6.2],
					zoom: 9,
					attributionControl: { compact: true },
					pitchWithRotate: false,
					dragRotate: false
				});
				made.touchZoomRotate.disableRotation();
				made.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
				map = made;
			} catch {
				failed = true;
			}
		}
		void show();
		return () => {
			closed = true;
			made?.remove();
			map = null;
			markers = [];
			driver = null;
			fitted = false;
		};
	});

	// Numbered stops, and the driver as a dot; both follow the trip as it changes.
	$effect(() => {
		if (!map || !lib) return;
		const bounds = new lib.LngLatBounds();
		for (const x of markers) x.remove();
		markers = stops.map((s) => {
			const dot = document.createElement('span');
			dot.className = `trip-stop trip-stop-${s.status}`;
			dot.textContent = String(s.seq);
			const at: [number, number] = [s.order.address!.longitude!, s.order.address!.latitude!];
			bounds.extend(at);
			return new lib!.Marker({ element: dot }).setLngLat(at).addTo(map!);
		});
		const p = trip.status === 'on_road' ? trip.position : null;
		if (p) {
			const at: [number, number] = [p.longitude, p.latitude];
			bounds.extend(at);
			if (!driver) {
				const dot = document.createElement('span');
				dot.className = 'driver-dot';
				driver = new lib.Marker({ element: dot }).setLngLat(at).addTo(map);
			} else driver.setLngLat(at);
		} else {
			driver?.remove();
			driver = null;
		}
		// Once: later the admin may be looking somewhere else.
		if (!fitted && !bounds.isEmpty()) {
			fitted = true;
			map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
		}
	});
</script>

{#if failed}
	<p class="p-4 text-sm text-destructive" role="alert">{pin.pinLoadFailed}</p>
{:else}
	<div
		bind:this={el}
		class="relative isolate z-0 h-72 w-full overflow-hidden rounded-lg border bg-muted"
		role="application"
		aria-label={md.map}
	></div>
{/if}
