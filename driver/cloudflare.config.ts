import { defineConfig } from 'cf/config';

// Read by the build and by `cf deploy`; deploy.sh fills in the domain.
const domain = process.env.DEPLOY_DOMAIN;

export default defineConfig({
	worker: {
		name: 'sa-ecommerce-driver',
		compatibilityDate: '2026-12-15',
		assets: { notFoundHandling: 'single-page-application' },
		...(domain ? { domains: [domain], workersDev: false } : {})
	}
});
