import { ApiError, type Locale, type PublicPromotion } from '@sa-ecommerce/api';
import { serverApi } from './api';
import { loadStore } from './store';

/**
 * What the store shows everyone; a page still opens when it cannot be read.
 * None in catalog mode: they only apply at checkout.
 */
export async function storePromotions(
	fetch: typeof globalThis.fetch,
	locale: Locale,
	productId?: string
): Promise<PublicPromotion[]> {
	if ((await loadStore(fetch, locale)).catalog_mode) return [];
	try {
		return (await serverApi(fetch).promotions.list({ product_id: productId, locale })).list;
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return [];
	}
}
