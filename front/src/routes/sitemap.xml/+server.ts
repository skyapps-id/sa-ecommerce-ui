import { PUBLIC_SITE_URL } from '$app/env/public';
import { ApiError, type Category } from '@sa-ecommerce/api';
import { serverApi } from '#lib/server/api.js';
import type { RequestHandler } from './$types';

const escapeXml = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function activeCategories(fetch: typeof globalThis.fetch): Promise<Category[]> {
	const api = serverApi(fetch);
	const out: Category[] = [];
	// Cap the walk so a runaway list can never hang the sitemap.
	for (let page = 1; page <= 50; page++) {
		const res = await api.categories.list({ is_active: true, page, limit: 100 });
		out.push(...res.list);
		if (!res.pagination.has_more) break;
	}
	return out;
}

export const GET: RequestHandler = async ({ fetch }) => {
	let categories: Category[] = [];
	try {
		categories = await activeCategories(fetch);
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
	}

	const urls = [
		`<url><loc>${PUBLIC_SITE_URL}/</loc></url>`,
		...categories.map(
			(c) =>
				`<url><loc>${escapeXml(`${PUBLIC_SITE_URL}/kategori/${c.slug}`)}</loc><lastmod>${c.updated_at}</lastmod></url>`
		)
	];
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

	return new Response(body, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
