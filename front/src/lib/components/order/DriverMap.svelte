<script lang="ts">
	import type { DriverPosition, OrderDriver, OrderDriverStatus } from '@sa-ecommerce/api';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import { DRIVER_EVERY_MS } from '#lib/driver.js';
	import { t } from '#lib/i18n/page.js';
	import { glide, halt, headingOf, startOf } from '#lib/map-glide.js';
	import { drawWay } from '#lib/map-way.js';
	import type * as MapLibre from 'maplibre-gl';
	import storePicture from '#lib/assets/store.webp';
	import VehicleMark from './VehicleMark.svelte';

	interface Props {
		position: DriverPosition;
		vehicle: OrderDriver['vehicle'];
		/** The delivery address, as [lng, lat]. */
		home: [number, number] | null;
		/** The road from the driver to it, past the stops before. */
		line: [number, number][];
		/** The road they came along, from the store on. */
		passed: [number, number][];
		store: [number, number] | null;
		/** Other stops come first: show the whole trip, not only what is left. */
		waiting: boolean;
		/** This address's place in the trip. */
		number?: number;
		/** The driver's other stops. */
		stops: OrderDriverStatus['stops'];
	}

	let { position, vehicle, home, line, passed, store, waiting, number, stops }: Props = $props();

	const m = $derived(t().orders.driver);
	let el = $state<HTMLDivElement | null>(null);
	let map = $state.raw<MapLibre.Map | null>(null);
	/** The style is there, so a line can be drawn on it. */
	let styled = $state(false);
	let failed = $state(false);
	let lib: typeof MapLibre | null = null;
	let pin = $state.raw<HTMLElement | null>(null);
	let others: MapLibre.Marker[] = [];
	let shop: MapLibre.Marker | null = null;
	let driver: MapLibre.Marker | null = null;
	/** The shopper moved the map: leave it where they look. */
	let looking = false;
	let dot = $state<HTMLSpanElement | null>(null);
	/** Where the vehicle points, in degrees from north. */
	let heading = $state(90);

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
					pin = mark('map-pin-wrap', '<span class="map-pin" aria-hidden="true"></span>');
					new ml.Marker({
						element: pin,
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
			others = [];
			shop = null;
			looking = false;
		};
	});

	// The driver drives on to each new place, and the view closes in with them.
	$effect(() => {
		const at: [number, number] = [position.longitude, position.latitude];
		if (!map || !lib || !dot) return;
		const first = !driver;
		const turned = driver ? headingOf(driver.getLngLat().toArray(), at) : startOf(line, at);
		if (turned != null) heading = turned;
		if (driver) glide(driver, at, DRIVER_EVERY_MS / 2);
		else driver = new lib.Marker({ element: dot }).setLngLat(at).addTo(map);
		if (looking) return;
		const bounds = new lib.LngLatBounds(at, at);
		if (home) bounds.extend(home);
		for (const p of line) bounds.extend(p);
		if (waiting) for (const p of passed) bounds.extend(p);
		map.fitBounds(bounds, { padding: 56, maxZoom: 16, duration: first ? 0 : 900 });
	});

	$effect(() => {
		if (pin) pin.dataset.number = number ? String(number) : '';
	});

	// The other stops, numbered as the driver visits them.
	$effect(() => {
		if (!map || !lib) return;
		for (const x of others) x.remove();
		others = stops.map((s) => {
			const dot = mark(`trip-stop ${s.done ? 'trip-stop-done' : ''}`, '');
			dot.textContent = String(s.number);
			return new lib!.Marker({ element: dot }).setLngLat(s.at).addTo(map!);
		});
	});

	$effect(() => {
		if (!map || !lib || !store) return;
		if (!shop) {
			const picture = new Image(44, 44);
			picture.src = storePicture;
			picture.alt = m.store;
			// Lower than its foot: the building stands on the place itself.
			shop = new lib.Marker({ element: picture, anchor: 'bottom', offset: [0, 9] })
				.setLngLat(store)
				.addTo(map);
		} else shop.setLngLat(store);
	});

	$effect(() => {
		if (!map || !styled) return;
		drawWay(map, 'passed', passed);
		drawWay(map, 'way', line);
	});
</script>

<!-- The map takes the inner element as its marker; out here it stays up to date. -->
<div hidden>
	<span bind:this={dot} class="driver-mark">
		<VehicleMark {vehicle} {heading} />
	</span>
</div>

{#if failed}
	<p class="text-note text-destructive" role="alert">{t().addresses.pinLoadFailed}</p>
{:else}
	<div
		bind:this={el}
		class="relative isolate z-0 h-72 w-full overflow-hidden rounded-xl bg-muted"
		role="application"
		aria-label={m.map}
	></div>
{/if}
