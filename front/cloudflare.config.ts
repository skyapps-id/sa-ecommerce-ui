import { bindings, defineConfig } from 'cf/config';

// Read by the build and by `cf deploy`; deploy.sh fills in the domain and the variables.
// Anything left out falls back to the default in src/env.ts.
const domain = process.env.DEPLOY_DOMAIN;
const names = ['API_BASE_URL', 'PUBLIC_SITE_URL', 'PUBLIC_MAP_STYLE_URL'];

export default defineConfig({
	worker: {
		name: 'sa-ecommerce-front',
		compatibilityDate: '2026-12-15',
		env: Object.fromEntries(
			names.flatMap((name) => {
				const value = process.env[name];
				return value ? [[name, bindings.text(value)]] : [];
			})
		),
		...(domain ? { domains: [domain], workersDev: false } : {})
	}
});
