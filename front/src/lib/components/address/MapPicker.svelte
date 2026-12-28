<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import LocateFixed from '@lucide/svelte/icons/locate-fixed';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import type * as MapLibre from 'maplibre-gl';

	interface Props {
		id: string;
		/** Form fields latitude and longitude, as text; both empty = no pin. */
		latitude?: string;
		longitude?: string;
		/** Where to look first: the chosen city's centre, as [lat, lng]. */
		center?: [number, number] | null;
		/** A pin is needed before the form can be sent (RFC 0007 W10). */
		required?: boolean;
		/** Already translated error text. */
		error?: string;
	}

	let {
		id,
		latitude = $bindable(''),
		longitude = $bindable(''),
		center = null,
		required = true,
		error
	}: Props = $props();

	const m = $derived(t().addresses);
	// Indonesia as a whole, when nothing better is known: [lat, lng].
	const INDONESIA: [number, number] = [-2.5, 118];

	let open = $state(false);
	let loading = $state(false);
	let loadFailed = $state(false);
	let locating = $state(false);
	let locateFailed = $state(false);
	let el = $state<HTMLDivElement | null>(null);
	// Pinned since the last server answer: that answer's error is stale.
	let touched = $state(false);
	$effect(() => {
		void error;
		touched = false;
	});
	const shownError = $derived(touched ? undefined : error);
	let map: MapLibre.Map | null = null;
	let marker: MapLibre.Marker | null = null;

	const pinned = $derived(latitude !== '' && longitude !== '');

	function set(lat: number, lng: number) {
		touched = true;
		latitude = lat.toFixed(6);
		longitude = lng.toFixed(6);
		marker?.setLngLat([lng, lat]);
	}

	/** The teardrop pin in the brand colour (styles in layout.css). */
	function pinElement(): HTMLElement {
		const wrap = document.createElement('span');
		wrap.className = 'map-pin-wrap';
		wrap.innerHTML = '<span class="map-pin" aria-hidden="true"></span>';
		return wrap;
	}

	async function openMap() {
		open = true;
		loading = true;
		loadFailed = false;
		await tick();
		if (!el) return;
		try {
			// MapLibre needs WebGL and window: load it only when the map is wanted.
			const [lib, worker] = await Promise.all([
				import('maplibre-gl'),
				// The worker is its own file; Vite's bundled copy cannot find it alone.
				import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
				import('maplibre-gl/dist/maplibre-gl.css')
			]);
			lib.setWorkerUrl(worker.default);
			const start: [number, number] = pinned
				? [Number(latitude), Number(longitude)]
				: (center ?? INDONESIA);
			map = new lib.Map({
				container: el,
				style: PUBLIC_MAP_STYLE_URL,
				center: [start[1], start[0]],
				zoom: pinned ? 17 : center ? 14 : 4,
				attributionControl: { compact: true },
				// A pin picker, not a globe: tilting and turning only get in the way.
				pitchWithRotate: false,
				dragRotate: false
			});
			map.touchZoomRotate.disableRotation();
			map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
			marker = new lib.Marker({ element: pinElement(), draggable: true, anchor: 'bottom' })
				.setLngLat([start[1], start[0]])
				.addTo(map);
			marker.on('dragend', () => {
				const p = marker!.getLngLat();
				set(p.lat, p.lng);
			});
			map.on('click', (e) => set(e.lngLat.lat, e.lngLat.lng));
			map.once('load', () => (loading = false));
			map.on('error', () => (loading = false));
			set(start[0], start[1]);
		} catch {
			loading = false;
			loadFailed = true;
		}
	}

	function remove() {
		latitude = '';
		longitude = '';
		map?.remove();
		map = marker = null;
		open = false;
	}

	function locate() {
		if (!navigator.geolocation) {
			locateFailed = true;
			return;
		}
		locating = true;
		locateFailed = false;
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				locating = false;
				set(pos.coords.latitude, pos.coords.longitude);
				map?.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 17 });
			},
			() => {
				locating = false;
				locateFailed = true;
			},
			{ enableHighAccuracy: true, timeout: 10000 }
		);
	}

	// Another city chosen while the map is open: move the map and pin there.
	let shownCenter = '';
	$effect(() => {
		const key = center ? center.join(',') : '';
		if (key === shownCenter) return;
		const first = shownCenter === '';
		shownCenter = key;
		if (center && map && !first) {
			map.jumpTo({ center: [center[1], center[0]], zoom: 14 });
			set(center[0], center[1]);
		}
	});

	onDestroy(() => map?.remove());
</script>

<div class="space-y-2">
	<input type="hidden" name="latitude" value={latitude} />
	<input type="hidden" name="longitude" value={longitude} />
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span id="{id}-label" class="block text-sm font-medium">
			{m.pin}
			{#if required}
				<span class="text-destructive" aria-hidden="true">*</span>
			{:else}
				<span class="font-normal text-muted-foreground">({t().auth.optional})</span>
			{/if}
		</span>
		{#if pinned}
			<span class="inline-flex items-center gap-1 text-sm font-medium text-primary">
				<MapPin class="size-4" aria-hidden="true" />{m.pinSet}
			</span>
		{/if}
	</div>

	{#if !open}
		<!-- Closed until asked for: the map library and tiles load only then. -->
		<button
			id="{id}-open"
			type="button"
			class={cn(
				'flex min-h-20 w-full items-center gap-4 rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-left transition-colors hover:border-primary hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
				shownError && 'border-destructive bg-destructive/5'
			)}
			onclick={openMap}
			aria-controls="{id}-map"
			aria-describedby={shownError ? `${id}-error` : undefined}
		>
			<span class="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-primary">
				<MapPin class="size-5" aria-hidden="true" />
			</span>
			<span class="min-w-0">
				<span class="block text-sm font-semibold text-primary">
					{pinned ? m.pinChange : m.pinAdd}
				</span>
				<span class="block text-sm text-muted-foreground">
					{required ? m.pinHintRequired : m.pinHint}
				</span>
			</span>
		</button>
	{/if}

	{#if open}
		<p class="text-sm text-muted-foreground">{m.pinDragHint}</p>
		<div class="relative">
			<div
				id="{id}-map"
				bind:this={el}
				class={cn(
					'relative isolate z-0 h-64 w-full overflow-hidden rounded-lg border bg-muted sm:h-72',
					shownError && 'border-destructive'
				)}
				role="application"
				aria-label={m.pinMap}
			></div>
			{#if loading}
				<p
					class="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground"
					role="status"
				>
					{m.pinLoading}
				</p>
			{/if}
		</div>
		{#if loadFailed}
			<p class="text-sm text-destructive" role="alert">{m.pinLoadFailed}</p>
		{/if}
		<div class="flex flex-wrap gap-2">
			<Button type="button" variant="outline" onclick={locate} disabled={locating}>
				<LocateFixed aria-hidden="true" />{m.pinUseMine}
			</Button>
			{#if !required}
				<Button type="button" variant="ghost" class="text-destructive" onclick={remove}>
					{m.pinRemove}
				</Button>
			{/if}
		</div>
		{#if locateFailed}<p class="text-sm text-destructive" role="status">{m.pinLocateFailed}</p>{/if}
	{/if}
	{#if shownError}<p id="{id}-error" class="text-sm text-destructive">{shownError}</p>{/if}
</div>
