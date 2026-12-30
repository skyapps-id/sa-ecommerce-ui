<script lang="ts">
	import type { DriverPosition, OrderDriver } from '@sa-ecommerce/api';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import { DRIVER_EVERY_MS } from '#lib/driver.js';
	import { t } from '#lib/i18n/page.js';
	import { glide, halt } from '#lib/map-glide.js';
	import type * as MapLibre from 'maplibre-gl';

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

	const BIKE =
		'<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>';
	const TRUCK =
		'<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>';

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
		if (!map || !lib) return;
		const first = !driver;
		if (driver) glide(driver, at, DRIVER_EVERY_MS / 2);
		else {
			const icon = `<svg viewBox="0 0 24 24" aria-hidden="true">${vehicle === 'motorcycle' ? BIKE : TRUCK}</svg>`;
			driver = new lib.Marker({ element: mark('driver-mark', icon) }).setLngLat(at).addTo(map);
		}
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
