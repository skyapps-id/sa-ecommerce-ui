<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import LocateFixed from '@lucide/svelte/icons/locate-fixed';
	import { PUBLIC_MAP_ATTRIBUTION, PUBLIC_MAP_TILE_URL } from '$app/env/public';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';
	import type * as Leaflet from 'leaflet';

	interface Props {
		id: string;
		/** Form fields latitude and longitude, as text; both empty = no pin. */
		latitude?: string;
		longitude?: string;
		/** Where to look first: the chosen city's centre. */
		center?: [number, number] | null;
		/** Already translated error text. */
		error?: string;
	}

	let {
		id,
		latitude = $bindable(''),
		longitude = $bindable(''),
		center = null,
		error
	}: Props = $props();

	const m = $derived(t().addresses);
	// Indonesia as a whole, when nothing better is known.
	const INDONESIA: [number, number] = [-2.5, 118];

	let open = $state(false);
	let locating = $state(false);
	let locateFailed = $state(false);
	let el = $state<HTMLDivElement | null>(null);
	let map: Leaflet.Map | null = null;
	let marker: Leaflet.Marker | null = null;
	let L: typeof Leaflet | null = null;

	const pinned = $derived(latitude !== '' && longitude !== '');

	function set(lat: number, lng: number) {
		latitude = lat.toFixed(6);
		longitude = lng.toFixed(6);
		marker?.setLatLng([lat, lng]);
	}

	async function openMap() {
		open = true;
		await tick();
		if (!el) return;
		// Leaflet touches window: load it only when the map is wanted.
		const [mod] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
		L = mod.default ?? mod;
		const start: [number, number] = pinned
			? [Number(latitude), Number(longitude)]
			: (center ?? INDONESIA);
		map = L.map(el, { zoomControl: true }).setView(start, pinned ? 17 : center ? 14 : 5);
		L.tileLayer(PUBLIC_MAP_TILE_URL, { maxZoom: 19, attribution: PUBLIC_MAP_ATTRIBUTION }).addTo(
			map
		);
		const icon = L.divIcon({
			className: '',
			html: '<span class="map-pin" aria-hidden="true"></span>',
			iconSize: [28, 28],
			iconAnchor: [14, 28]
		});
		marker = L.marker(start, { draggable: true, icon, keyboard: true, title: m.pinMap }).addTo(map);
		marker.on('dragend', () => {
			const p = marker!.getLatLng();
			set(p.lat, p.lng);
		});
		map.on('click', (e: Leaflet.LeafletMouseEvent) => set(e.latlng.lat, e.latlng.lng));
		set(start[0], start[1]);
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
				map?.setView([pos.coords.latitude, pos.coords.longitude], 17);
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
			map.setView(center, 14);
			set(center[0], center[1]);
		}
	});

	onDestroy(() => map?.remove());
</script>

<div class="space-y-2">
	<input type="hidden" name="latitude" value={latitude} />
	<input type="hidden" name="longitude" value={longitude} />
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div>
			<span id="{id}-label" class="block text-sm font-medium">{m.pin}</span>
			<p class="text-sm text-muted-foreground">
				{#if pinned}
					<span class="inline-flex items-center gap-1 text-primary">
						<MapPin class="size-4" aria-hidden="true" />{m.pinSet}
					</span>
				{:else}
					{m.pinHint}
				{/if}
			</p>
		</div>
		{#if !open}
			<Button type="button" variant="outline" onclick={openMap} aria-controls="{id}-map">
				<MapPin aria-hidden="true" />{m.pinAdd}
			</Button>
		{/if}
	</div>

	{#if open}
		<p class="text-sm text-muted-foreground">{m.pinDragHint}</p>
		<div
			id="{id}-map"
			bind:this={el}
			class="h-64 w-full overflow-hidden rounded-md border sm:h-72"
			role="application"
			aria-label={m.pinMap}
		></div>
		<div class="flex flex-wrap gap-2">
			<Button type="button" variant="outline" onclick={locate} disabled={locating}>
				<LocateFixed aria-hidden="true" />{m.pinUseMine}
			</Button>
			<Button type="button" variant="ghost" class="text-destructive" onclick={remove}>
				{m.pinRemove}
			</Button>
		</div>
		{#if locateFailed}<p class="text-sm text-destructive" role="status">{m.pinLocateFailed}</p>{/if}
	{/if}
	{#if error}<p class="text-sm text-destructive">{error}</p>{/if}
</div>
