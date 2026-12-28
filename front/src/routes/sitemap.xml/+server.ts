import { PUBLIC_SITE_URL } from '$app/env/public';
import { ApiError, type ListResult } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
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

const entry = (path: string, lastmod?: string) =>
	`<url><loc>${escapeXml(`${PUBLIC_SITE_URL}${path}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;

export const GET: RequestHandler = async ({ fetch }) => {
	const api = serverApi(fetch);
	const urls = [entry('/')];
	try {
		const [categories, products] = await Promise.all([
			all((page) => api.categories.list({ page, limit: 100 })),
			all((page) => api.products.list({ page, limit: 100 }))
		]);
		urls.push(...categories.map((c) => entry(`/categories/${c.slug}`, c.updated_at)));
		urls.push(...products.map((p) => entry(`/products/${p.slug}`)));
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
	}

	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

	return new Response(body, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
