<script lang="ts">
	import type { DriverPosition } from '@sa-ecommerce/api';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import { t } from '#lib/i18n/page.js';
	import type * as MapLibre from 'maplibre-gl';

	interface Props {
		position: DriverPosition;
		/** The delivery address, as [lng, lat]. */
		home: [number, number] | null;
	}

	let { position, home }: Props = $props();

	const m = $derived(t().orders.driver);
	let el = $state<HTMLDivElement | null>(null);
	let map = $state.raw<MapLibre.Map | null>(null);
	let failed = $state(false);
	let lib: typeof MapLibre | null = null;
	let driver: MapLibre.Marker | null = null;

	function mark(className: string, inner = ''): HTMLElement {
		const e = document.createElement('span');
		e.className = className;
		e.innerHTML = inner;
		return e;
	}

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
					center: [position.longitude, position.latitude],
					zoom: 14,
					attributionControl: { compact: true },
					pitchWithRotate: false,
					dragRotate: false
				});
				made.touchZoomRotate.disableRotation();
				made.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
				if (home) {
					new ml.Marker({
						element: mark('map-pin-wrap', '<span class="map-pin" aria-hidden="true"></span>'),
						anchor: 'bottom'
					})
						.setLngLat(home)
						.addTo(made);
					// Both ends in view once; later the shopper may be looking around.
					const bounds = new ml.LngLatBounds(home, home);
					bounds.extend([position.longitude, position.latitude]);
					made.fitBounds(bounds, { padding: 64, maxZoom: 16, duration: 0 });
				}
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
			driver = null;
		};
	});

	$effect(() => {
		const at: [number, number] = [position.longitude, position.latitude];
		if (!map || !lib) return;
		if (driver) driver.setLngLat(at);
		else driver = new lib.Marker({ element: mark('driver-dot') }).setLngLat(at).addTo(map);
	});
</script>

{#if failed}
	<p class="text-sm text-destructive" role="alert">{t().addresses.pinLoadFailed}</p>
{:else}
	<div
		bind:this={el}
		class="relative isolate z-0 h-[55dvh] max-h-112 w-full overflow-hidden rounded-xl border bg-muted"
		role="application"
		aria-label={m.map}
	></div>
{/if}
