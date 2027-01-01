import { redirect } from '@sveltejs/kit';
import type { Locale, PublicStore } from '@sa-ecommerce/api';
import { fallbackStore } from '#lib/config.js';
import { localizePath } from '#lib/i18n/index.js';
import { serverApi } from './api';

// Every page needs the store's name and logo, and they rarely change: keep
// them in memory briefly instead of asking the API on every request.
const TTL_MS = 15_000;
const cache = new Map<Locale, { at: number; store: PublicStore }>();

export async function loadStore(
	fetch: typeof globalThis.fetch,
	locale: Locale
): Promise<PublicStore> {
	const hit = cache.get(locale);
	if (hit && Date.now() - hit.at < TTL_MS) return hit.store;
	try {
		const store = await serverApi(fetch).store.get(locale);
		cache.set(locale, { at: Date.now(), store });
		return store;
	} catch {
		// The last known identity beats none; pages still render without the API.
		return hit?.store ?? fallbackStore(locale);
	}
}

/** Cart and checkout do not exist while the store is only a catalog (server RFC 0013). */
export async function requireOrders(fetch: typeof globalThis.fetch, locale: Locale) {
	if ((await loadStore(fetch, locale)).catalog_mode) redirect(303, localizePath('/', locale));
}
