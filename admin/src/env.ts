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
	}
});
