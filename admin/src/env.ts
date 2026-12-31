import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_API_BASE_URL: {
		public: true,
		// Inlined at build time: the admin is a static SPA without a server.
		static: true,
		description: 'Server API base URL, called from the browser.',
		schema: (v) => (v || 'http://localhost:8080').replace(/\/+$/, '')
	},
	PUBLIC_FRONT_URL: {
		public: true,
		static: true,
		description: 'Public origin of the shop, for "Lihat di toko" links.',
		schema: (v) => (v || 'http://localhost:5173').replace(/\/+$/, '')
	},
	PUBLIC_MAP_STYLE_URL: {
		public: true,
		static: true,
		description:
			'MapLibre style for the store pin: OpenStreetMap data from OpenFreeMap, free and without a key.',
		schema: (v) => v || 'https://tiles.openfreemap.org/styles/liberty'
	},
	PUBLIC_DRIVER_URL: {
		public: true,
		static: true,
		description: 'Where the driver app is served; drivers who sign in here are sent there.',
		schema: (v) => (v || 'http://localhost:5175').replace(/\/+$/, '')
	}
});
