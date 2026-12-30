import { PUBLIC_SITE_URL } from '$app/env/public';
import { LOCALES } from '@sa-ecommerce/api';
import { localizePath } from '#lib/i18n/index.js';
import type { RequestHandler } from './$types';

// Private and transactional pages carry no search value, in any language.
const PRIVATE = [
	'/cart',
	'/checkout',
	'/account',
	'/login',
	'/register',
	'/forgot-password',
	'/reset-password',
	'/verify-email',
	'/search'
];
const DISALLOW = LOCALES.flatMap((l) => PRIVATE.map((p) => localizePath(p, l)));

export const GET: RequestHandler = () => {
	const body = [
		'User-agent: *',
		...DISALLOW.map((p) => `Disallow: ${p}`),
		'',
		`Sitemap: ${PUBLIC_SITE_URL}/sitemap.xml`,
		''
	].join('\n');
	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
