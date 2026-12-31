import type { GeoJSONSource, Map } from 'maplibre-gl';

/** The way ahead in blue; the way already driven is the same blue, faded. */
const COLOR = { way: '#2563eb', passed: '#a3bbf0' };

/** Draws a line along the roads, or moves the one that is there. */
export function drawWay(map: Map, id: keyof typeof COLOR, coordinates: [number, number][]) {
	const data = {
		type: 'Feature' as const,
		properties: {},
		geometry: { type: 'LineString' as const, coordinates }
	};
	const source = map.getSource<GeoJSONSource>(id);
	if (source) {
		source.setData(data);
		return;
	}
	map.addSource(id, { type: 'geojson', data });
	const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;
	for (const [layer, color, width] of [
		[`${id}-edge`, '#ffffff', 9],
		[id, COLOR[id], 5]
	] as const) {
		map.addLayer({
			id: layer,
			type: 'line',
			source: id,
			layout,
			paint: { 'line-color': color, 'line-width': width }
		});
	}
}
