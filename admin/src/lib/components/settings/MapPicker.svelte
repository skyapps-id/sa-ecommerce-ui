<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import LocateFixedIcon from '@lucide/svelte/icons/locate-fixed';
	import { PUBLIC_MAP_STYLE_URL } from '$app/env/public';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';
	import type * as MapLibre from 'maplibre-gl';

	interface Props {
		id: string;
		/** The pin; both empty = no pin. */
		latitude?: number | null;
		longitude?: number | null;
		/** Where to look first: the chosen city's centre, as [lat, lng]. */
		center?: [number, number] | null;
		required?: boolean;
		/** Shows the map at once. */
		startOpen?: boolean;
		/** Instead of the texts about the store's own place. */
		label?: string;
		hint?: string;
		/** Already translated error text. */
		error?: string;
	}

	let {
		id,
		latitude = $bindable(),
		longitude = $bindable(),
		center = null,
		required = false,
		startOpen = false,
		label,
		hint,
		error
	}: Props = $props();

	const m = $derived(t().shipping);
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

	const pinned = $derived(latitude != null && longitude != null);

	// Six decimals (about 10 cm) is what the server stores.
	const round = (n: number) => Math.round(n * 1e6) / 1e6;

	function set(lat: number, lng: number) {
		touched = true;
		latitude = round(lat);
		longitude = round(lng);
		marker?.setLngLat([lng, lat]);
	}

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
			// MapLibre is large: load it only when the map is wanted.
			const [lib, worker] = await Promise.all([
				import('maplibre-gl'),
				// The worker is its own file; Vite's bundled copy cannot find it alone.
				import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
				import('maplibre-gl/dist/maplibre-gl.css')
			]);
			lib.setWorkerUrl(worker.default);
			const start: [number, number] =
				latitude != null && longitude != null ? [latitude, longitude] : (center ?? INDONESIA);
			map = new lib.Map({
				container: el,
				style: PUBLIC_MAP_STYLE_URL,
				center: [start[1], start[0]],
				zoom: pinned ? 17 : center ? 14 : 4,
				attributionControl: { compact: true },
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
	let shownCenter: string | null = null;
	$effect(() => {
		const key = center ? center.join(',') : '';
		if (key === shownCenter) return;
		const first = shownCenter === null;
		shownCenter = key;
		if (center && map && !first) {
			map.jumpTo({ center: [center[1], center[0]], zoom: 14 });
			set(center[0], center[1]);
		}
	});

	onMount(() => {
		if (startOpen) void openMap();
	});
	onDestroy(() => map?.remove());
</script>

<div class="space-y-2">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span id="{id}-label" class="text-sm font-medium">
			{label ?? m.pin}
			{#if required}<span class="text-destructive" aria-hidden="true">*</span>{/if}
		</span>
		{#if pinned}
			<span class="inline-flex items-center gap-1 text-sm font-medium text-primary">
				<MapPinIcon class="size-4" aria-hidden="true" />{m.pinSet}
				<span class="font-mono text-xs font-normal text-muted-foreground">
					{latitude?.toFixed(5)}, {longitude?.toFixed(5)}
				</span>
			</span>
		{/if}
	</div>

	{#if !open}
		<button
			id="{id}-open"
			type="button"
			class={cn(
				'flex min-h-16 w-full items-center gap-3 rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-left transition-colors hover:border-primary hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
				shownError && 'border-destructive bg-destructive/5'
			)}
			onclick={openMap}
			aria-controls="{id}-map"
			aria-describedby={shownError ? `${id}-error` : undefined}
		>
			<span
				class="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
			>
				<MapPinIcon class="size-5" aria-hidden="true" />
			</span>
			<span class="min-w-0">
				<span class="block text-sm font-semibold text-primary">
					{pinned ? m.pinChange : m.pinAdd}
				</span>
				<span class="block text-sm text-muted-foreground">{m.pinHint}</span>
			</span>
		</button>
	{:else}
		<p class="text-sm text-muted-foreground">{hint ?? m.pinDragHint}</p>
		<div class="relative">
			<div
				id="{id}-map"
				bind:this={el}
				class={cn(
					'relative isolate z-0 h-72 w-full overflow-hidden rounded-lg border bg-muted',
					shownError && 'border-destructive'
				)}
				role="application"
				aria-label={label ?? m.pinMap}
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
		{#if loadFailed}<p class="text-sm text-destructive" role="alert">{m.pinLoadFailed}</p>{/if}
		<Button type="button" variant="outline" onclick={locate} disabled={locating}>
			<LocateFixedIcon aria-hidden="true" />{m.pinUseMine}
		</Button>
		{#if locateFailed}<p class="text-sm text-destructive" role="status">{m.pinLocateFailed}</p>{/if}
	{/if}
	{#if shownError}<p id="{id}-error" class="text-sm text-destructive">{shownError}</p>{/if}
</div>
