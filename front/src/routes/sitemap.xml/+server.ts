import { PUBLIC_SITE_URL } from '$app/env/public';
import { ApiError, DEFAULT_LOCALE, LOCALES, type ListResult } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import { alternatesFromSlugs, alternatesOf, type Alternates } from '#lib/i18n/index.js';
import type { RequestHandler } from './$types';

const escapeXml = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Walks every page of a list; capped so a runaway list can never hang the sitemap. */
async function all<T>(fetchPage: (page: number) => Promise<ListResult<T>>): Promise<T[]> {
	const out: T[] = [];
	for (let page = 1; page <= 50; page++) {
		const res = await fetchPage(page);
		out.push(...res.list);
		if (!res.pagination.has_more) break;
	}
	return out;
}

const abs = (path: string) => escapeXml(`${PUBLIC_SITE_URL}${path}`);

/** One <url> per language, each listing every language (Google's sitemap hreflang). */
function entries(alternates: Alternates, lastmod?: string): string[] {
	const links = [
		...LOCALES.map(
			(l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(alternates[l])}"/>`
		),
		`<xhtml:link rel="alternate" hreflang="x-default" href="${abs(alternates[DEFAULT_LOCALE])}"/>`
	].join('');
	const mod = lastmod ? `<lastmod>${lastmod}</lastmod>` : '';
	return LOCALES.map((l) => `<url><loc>${abs(alternates[l])}</loc>${mod}${links}</url>`);
}

export const GET: RequestHandler = async ({ fetch }) => {
	const api = serverApi(fetch);
	const urls = [
		...entries(alternatesOf('/')),
		...entries(alternatesOf('/categories')),
		...entries(alternatesOf('/promo'))
	];
	try {
		const [categories, products] = await Promise.all([
			all((page) => api.categories.list({ page, limit: 100 })),
			all((page) => api.products.list({ page, limit: 100 }))
		]);
		for (const c of categories) {
			urls.push(...entries(alternatesFromSlugs('/categories/', c.slugs), c.updated_at));
		}
		for (const p of products) urls.push(...entries(alternatesFromSlugs('/products/', p.slugs)));
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
	}

	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;

	return new Response(body, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
