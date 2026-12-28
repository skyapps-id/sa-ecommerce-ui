import { error } from '@sveltejs/kit';
import { ApiError, type PublicCategory } from '@sa-ecommerce/api';
import { localeFromParam } from '#lib/i18n/index.js';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

/** Every active category, top level first, each with its children. */
export const load: PageServerLoad = async ({ fetch, params, setHeaders }) => {
	const api = serverApi(fetch);
	const locale = localeFromParam(params.lang);

	let all: PublicCategory[];
	try {
		all = (await api.categories.list({ limit: 100, locale })).list;
	} catch (e) {
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}

	const bySort = (a: PublicCategory, b: PublicCategory) =>
		(a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name);
	const groups = all
		.filter((c) => !c.parent_id)
		.sort(bySort)
		.map((c) => ({ ...c, children: all.filter((x) => x.parent_id === c.id).sort(bySort) }));

	setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
	return { groups };
};
