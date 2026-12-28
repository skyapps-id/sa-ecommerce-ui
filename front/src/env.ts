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
	}
});
