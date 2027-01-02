import { ApiError, type Locale, type PublicCategory } from '@sa-ecommerce/api';
import type { CategoryProducts } from '#lib/showcase.js';
import { serverApi } from './api.js';

const TTL_MS = 60_000;
const PER_CATEGORY = 8;

const cache = new Map<Locale, { at: number; key: string; groups: CategoryProducts[] }>();

/**
 * The newest products of each category, for the home page. One request per
 * category, so the answer is kept for a minute: as long as the page itself may
 * be cached. Only finished answers are kept: on Cloudflare Workers one request
 * cannot wait for what another one started.
 */
export async function categoryProducts(
	fetch: typeof globalThis.fetch,
	categories: PublicCategory[],
	locale: Locale
): Promise<CategoryProducts[]> {
	const key = categories.map((c) => `${c.id}@${c.updated_at}`).join();
	const hit = cache.get(locale);
	if (hit && hit.key === key && Date.now() - hit.at < TTL_MS) return hit.groups;

	const api = serverApi(fetch);
	try {
		const groups = await Promise.all(
			categories.map(async (category) => {
				const { list } = await api.products.list({
					category: category.slug,
					sort: 'newest',
					limit: PER_CATEGORY,
					locale
				});
				return { category, products: list };
			})
		);
		cache.set(locale, { at: Date.now(), key, groups });
		return groups;
	} catch (e) {
		// The page works without them; the next visit tries again.
		if (!(e instanceof ApiError)) throw e;
		return [];
	}
}
