import { defineEnvVars } from '@sveltejs/kit/env';

const trimSlash = (v: string) => v.replace(/\/+$/, '');

export const variables = defineEnvVars({
	API_BASE_URL: {
		description: 'Server API base URL, read on the server only (SSR load functions).',
		schema: (v) => trimSlash(v || 'http://localhost:8080')
	},
	PUBLIC_SITE_URL: {
		public: true,
		description: 'Public origin of the front, used for canonical URLs, Open Graph and the sitemap.',
		schema: (v) => trimSlash(v || 'http://localhost:5173')
	},
	PUBLIC_MAP_TILE_URL: {
		public: true,
		description:
			'Map tiles for the address pin. OpenStreetMap is for development only; use a tile provider in production.',
		schema: (v) => v || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
	},
	PUBLIC_MAP_ATTRIBUTION: {
		public: true,
		description: 'Credit line the tile provider requires, shown on the map (HTML).',
		schema: (v) => v || '&copy; OpenStreetMap contributors'
	}
});
