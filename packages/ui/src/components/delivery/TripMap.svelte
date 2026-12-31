<script lang="ts">
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import type * as MapLibre from 'maplibre-gl';
	import MapPinPlusIcon from '@lucide/svelte/icons/map-pin-plus';
	import storePicture from '#lib/assets/store.webp';
	import { Button } from '#lib/components/ui/button/index.js';
	import { distanceText, minutesOf, stopsLeft } from '#lib/delivery.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cut, glide, halt, headingOf, startOf } from '#lib/map-glide.js';
	import { drawWay } from '#lib/map-way.js';
	import { tripRouteQuery } from '#lib/trip-route.svelte.js';
	import { cn } from '#lib/utils.js';
	import PinDialog from './PinDialog.svelte';
	import VehicleMark from './VehicleMark.svelte';

	interface Props {
		trip: Trip;
		class?: string;
		/** Set for those who may mark a stop without a pin, right from the map. */
		onDone?: (t: Trip) => void;
		/** The driver's own phone knows better than the last report. */
		at?: [number, number] | null;
		/** The whole way under the map; off where it is said elsewhere. */
		total?: boolean;
		/** Only the map, edge to edge; what is under it is said elsewhere. */
		bare?: boolean;
	}
	let {
		trip,
		class: className = 'h-72',
		onDone,
		at: own = null,
		total = true,
		bare = false
	}: Props = $props();
	const routeQ = tripRouteQuery(() => trip);
	const open = $derived(trip.status === 'assigned' || trip.status === 'on_road');
	const route = $derived(open ? routeQ.data : undefined);
	const left = $derived(stopsLeft(trip.stops));
	const noPins = $derived(
		open ? left.filter((s) => s.order.address && s.order.address.latitude == null) : []
	);
	/** The stop being marked: kept while its dialog closes. */
	let marking = $state.raw<TripStop | null>(null);
	let pinOpen = $state(false);
	const pin = $derived(t().map);
	const md = $derived(t().delivery.detail);

	let el = $state<HTMLDivElement | null>(null);
	let map = $state.raw<MapLibre.Map | null>(null);
	let lib: typeof MapLibre | null = null;
	let failed = $state(false);
	/** The style is there, so a line can be drawn on it. */
	let styled = $state(false);
	let markers: MapLibre.Marker[] = [];
	let driver: MapLibre.Marker | null = null;
	let store: MapLibre.Marker | null = null;
	let driverDot = $state<HTMLSpanElement | null>(null);
	/** Where the vehicle points, in degrees from north. */
	let heading = $state(90);
	let moved = false;
	/** What the view was last fitted to. */
	let fitted = '';

	const p = $derived(trip.status === 'on_road' ? trip.position : null);
	const driverAt = $derived<[number, number] | null>(own ?? (p ? [p.longitude, p.latitude] : null));
	/** The way ahead and the way already driven; they meet at the driver. */
	const ways = $derived.by(() => {
		const ahead = route?.line ?? [];
		const passed = route?.passed ?? [];
		// They drove on since the way was asked for.
		const c = driverAt && !route?.from_store && cut(ahead, driverAt, 1000);
		return c ? { ahead: c.after, passed: [...passed, ...c.before] } : { ahead, passed };
	});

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
					dragRotate: false,
					// The page scrolls on when a finger or the wheel passes the map.
					cooperativeGestures: true,
					locale: {
						'CooperativeGesturesHandler.WindowsHelpText': md.gesture.ctrl,
						'CooperativeGesturesHandler.MacHelpText': md.gesture.cmd,
						'CooperativeGesturesHandler.MobileHelpText': md.gesture.touch,
						'FullscreenControl.Enter': md.gesture.enter,
						'FullscreenControl.Exit': md.gesture.exit
					}
				});
				made.touchZoomRotate.disableRotation();
				made.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
				made.addControl(new ml.FullscreenControl(), 'top-right');
				made.once('load', () => {
					styled = !closed;
					// Folded behind its button: open, it covers the way on a phone.
					container
						.querySelector('.maplibregl-ctrl-attrib')
						?.classList.remove('maplibregl-compact-show');
				});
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
			markers = [];
			driver = store = null;
			fitted = '';
		};
	});

	// The way along the roads, under the markers.
	$effect(() => {
		if (!map || !styled) return;
		drawWay(map, 'passed', ways.passed);
		drawWay(map, 'way', ways.ahead);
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
		const home = route?.store;
		if (home) {
			const at: [number, number] = [home[0], home[1]];
			bounds.extend(at);
			if (!store) {
				const shop = new Image(44, 44);
				shop.src = storePicture;
				shop.alt = md.store;
				// Lower than its foot: the building stands on the place itself.
				store = new lib.Marker({ element: shop, anchor: 'bottom', offset: [0, 9] })
					.setLngLat(at)
					.addTo(map);
			} else store.setLngLat(at);
		} else {
			store?.remove();
			store = null;
		}
		const at = driverAt;
		if (trip.status === 'on_road' && at && driverDot) {
			// A driver in another city would zoom the stops away.
			const b = bounds.isEmpty() ? null : bounds.getCenter();
			if (!b || (Math.abs(b.lat - at[1]) < 0.5 && Math.abs(b.lng - at[0]) < 0.5)) bounds.extend(at);
			if (!driver) {
				driver = new lib.Marker({ element: driverDot }).setLngLat(at).addTo(map);
				moved = false;
			} else {
				const turned = headingOf(driver.getLngLat().toArray(), at);
				if (turned != null) {
					heading = turned;
					moved = true;
				}
				glide(driver, at, own ? 1000 : 10_000);
			}
		} else {
			halt(driver);
			driver?.remove();
			driver = null;
		}
		const line = route?.line ?? [];
		// Until they move, they point down the road ahead.
		if (at && !moved) heading = startOf(line, at) ?? heading;
		for (const at of line) bounds.extend(at);
		// Only when there is something new: the admin may be looking somewhere else.
		const shown = `${stops.length} ${!!home} ${!!line.length}`;
		if (fitted !== shown && !bounds.isEmpty()) {
			fitted = shown;
			map.fitBounds(bounds, {
				padding: bare ? { top: 56, bottom: 72, left: 48, right: 56 } : 48,
				maxZoom: 15,
				duration: 0
			});
		}
	});
</script>

<!-- The map takes the inner element as its marker; out here it stays up to date. -->
<div hidden>
	<span bind:this={driverDot} class="driver-mark">
		<VehicleMark vehicle={trip.driver.vehicle} {heading} />
	</span>
</div>

{#if failed}
	<p class="p-4 text-sm text-destructive" role="alert">{pin.pinLoadFailed}</p>
{:else}
	<div
		class={cn(
			'relative isolate w-full overflow-hidden bg-muted',
			!bare && 'rounded-lg border',
			className
		)}
	>
		<div bind:this={el} class="size-full" role="application" aria-label={md.map}></div>
		{#if noPins.length && onDone}
			<div
				class="absolute inset-x-3 bottom-9 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 shadow-md"
			>
				<p class="min-w-40 flex-1 text-base">
					{md.markFirst(noPins[0].order.address?.recipient_name ?? '')}
				</p>
				<Button
					class="h-11 max-sm:w-full"
					onclick={() => {
						marking = noPins[0];
						pinOpen = true;
					}}
				>
					<MapPinPlusIcon aria-hidden="true" />{t().delivery.pin.add}
				</Button>
			</div>
		{/if}
	</div>
	{#if !bare}
		{#if total && route?.line.length}
			<p class="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 text-base">
				<span class="font-semibold tabular-nums">
					{md.way(distanceText(route.distance, locale.current), minutesOf(route.duration))}
				</span>
				<span class="text-note text-muted-foreground">{md.wayHelp}</span>
			</p>
		{/if}
		{#if route?.line.length && route.from_store && trip.status === 'on_road'}
			<p class="mt-2 text-note text-warning-text">{md.fromStore}</p>
		{/if}
		{#if noPins.length > (onDone ? 1 : 0)}
			<p class="mt-2 text-note text-warning-text">{md.noPinN(noPins.length)}</p>
		{/if}
	{/if}
{/if}

{#if marking && onDone}
	<PinDialog bind:open={pinOpen} {trip} stop={marking} {onDone} />
{/if}
