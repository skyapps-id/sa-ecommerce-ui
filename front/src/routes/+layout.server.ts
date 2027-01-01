import { localeFromPath } from '#lib/i18n/index.js';
import { loadStore } from '#lib/server/store.js';
import { cartApi, cartCount, mayHaveCart } from '#lib/server/cart.js';
import type { LayoutServerLoad } from './$types';

/** The store's identity, and only what the header needs about the shopper. */
export const load: LayoutServerLoad = async (event) => {
	const { locals, cookies, url, fetch } = event;
	const locale = localeFromPath(url.pathname);
	const store = await loadStore(fetch, locale);
	let count = cartCount(cookies) ?? 0;
	// No cached count yet (new device, or just signed in): ask once. This also
	// merges a guest cart into the account right after sign-in.
	if (!store.catalog_mode && cartCount(cookies) === null && mayHaveCart(event)) {
		try {
			count = (await cartApi(event, locale).current()).item_count;
		} catch {
			// The badge is not worth failing the page for.
		}
	}
	return {
		store,
		customer: locals.customer ? { name: locals.customer.name } : null,
		cartCount: count
	};
};
