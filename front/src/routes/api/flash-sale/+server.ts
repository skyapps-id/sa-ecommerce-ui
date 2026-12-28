import { json } from '@sveltejs/kit';
import { localeFromParam } from '#lib/i18n/index.js';
import { serverApi } from '#lib/server/api.js';
import type { RequestHandler } from './$types';

/**
 * The current flash sale, fresh: the home page asks again when a countdown
 * ends, since its own HTML may be cached for a minute (server RFC 0009 §6).
 */
export const GET: RequestHandler = async ({ url, fetch, setHeaders }) => {
	const locale = localeFromParam(url.searchParams.get('lang') ?? undefined);
	const { flash_sale } = await serverApi(fetch).flashSales.current(locale);
	setHeaders({ 'cache-control': 'no-store' });
	return json(flash_sale);
};
