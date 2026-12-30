<script lang="ts">
	import type { DriverPosition, OrderDriver } from '@sa-ecommerce/api';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import { DRIVER_EVERY_MS } from '#lib/driver.js';
	import { t } from '#lib/i18n/page.js';
	import { glide, halt, TURNS } from '#lib/map-glide.js';
	import type * as MapLibre from 'maplibre-gl';
	import VehicleIcon from './VehicleIcon.svelte';

	interface Props {
		position: DriverPosition;
		vehicle: OrderDriver['vehicle'];
		/** The delivery address, as [lng, lat]. */
		home: [number, number] | null;
		/** The road from the driver to it. */
		line: [number, number][];
	}

	let { position, vehicle, home, line }: Props = $props();

	const m = $derived(t().orders.driver);
	let el = $state<HTMLDivElement | null>(null);
	let map = $state.raw<MapLibre.Map | null>(null);
	/** The style is there, so a line can be drawn on it. */
	let styled = $state(false);
	let failed = $state(false);
	let lib: typeof MapLibre | null = null;
	let driver: MapLibre.Marker | null = null;
	/** The shopper moved the map: leave it where they look. */
	let looking = false;
	let dot = $state<HTMLSpanElement | null>(null);
	/** The vehicle looks the way it drives: the picture faces right. */
	let west = $state(false);

	function mark(className: string, inner: string): HTMLElement {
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
					dragRotate: false,
					// The page scrolls on when a finger or the wheel passes the map.
					cooperativeGestures: true,
					locale: {
						'CooperativeGesturesHandler.WindowsHelpText': m.gesture.ctrl,
						'CooperativeGesturesHandler.MacHelpText': m.gesture.cmd,
						'CooperativeGesturesHandler.MobileHelpText': m.gesture.touch
					}
				});
				made.touchZoomRotate.disableRotation();
				made.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
				made.on('movestart', (e) => {
					if (e.originalEvent) looking = true;
				});
				made.once('load', () => {
					styled = !closed;
					// Folded behind its button: open, it covers the way on a phone.
					container
						.querySelector('.maplibregl-ctrl-attrib')
						?.classList.remove('maplibregl-compact-show');
				});
				if (home) {
					new ml.Marker({
						element: mark('map-pin-wrap', '<span class="map-pin" aria-hidden="true"></span>'),
						anchor: 'bottom'
					})
						.setLngLat(home)
						.addTo(made);
				}
				map = made;
			} catch {
				failed = true;
			}
		}
		void show();
		return () => {
			closed = true;
			halt(driver);
			made?.remove();
			map = null;
			styled = false;
			driver = null;
			looking = false;
		};
	});

	// The driver drives on to each new place, and the view closes in with them.
	$effect(() => {
		const at: [number, number] = [position.longitude, position.latitude];
		if (!map || !lib || !dot) return;
		const first = !driver;
		const toward = driver ? at[0] - driver.getLngLat().lng : home ? home[0] - at[0] : 0;
		if (Math.abs(toward) > TURNS) west = toward < 0;
		if (driver) glide(driver, at, DRIVER_EVERY_MS / 2);
		else driver = new lib.Marker({ element: dot }).setLngLat(at).addTo(map);
		if (looking) return;
		const bounds = new lib.LngLatBounds(at, at);
		if (home) bounds.extend(home);
		for (const p of line) bounds.extend(p);
		map.fitBounds(bounds, { padding: 56, maxZoom: 16, duration: first ? 0 : 900 });
	});

	$effect(() => {
		if (!map || !styled) return;
		const data = {
			type: 'Feature' as const,
			properties: {},
			geometry: { type: 'LineString' as const, coordinates: line }
		};
		const source = map.getSource<MapLibre.GeoJSONSource>('way');
		if (source) {
			source.setData(data);
			return;
		}
		map.addSource('way', { type: 'geojson', data });
		const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;
		for (const [id, color, width] of [
			['way-edge', '#ffffff', 9],
			['way', '#2563eb', 5]
		] as const) {
			map.addLayer({
				id,
				type: 'line',
				source: 'way',
				layout,
				paint: { 'line-color': color, 'line-width': width }
			});
		}
	});
</script>

<!-- The map takes the inner element as its marker; out here it stays up to date. -->
<div hidden>
	<span bind:this={dot} class="driver-mark">
		<VehicleIcon {vehicle} class={west ? '-scale-x-100' : ''} />
	</span>
</div>

{#if failed}
	<p class="text-note text-destructive" role="alert">{t().addresses.pinLoadFailed}</p>
{:else}
	<div
		bind:this={el}
		class="relative isolate z-0 h-72 w-full overflow-hidden rounded-xl bg-muted sm:h-96"
		role="application"
		aria-label={m.map}
	></div>
{/if}
