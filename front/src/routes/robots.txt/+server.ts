import { PUBLIC_SITE_URL } from '$app/env/public';
import type { RequestHandler } from './$types';

// Private and transactional pages carry no search value.
const DISALLOW = ['/cart', '/checkout', '/account', '/login', '/search'];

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
