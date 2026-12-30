import { ApiError, type Locale, type PublicPromotion } from '@sa-ecommerce/api';
import { serverApi } from './api';

/** What the store shows everyone; a page still opens when it cannot be read. */
export async function storePromotions(
	fetch: typeof globalThis.fetch,
	locale: Locale,
	productId?: string
): Promise<PublicPromotion[]> {
	try {
		return (await serverApi(fetch).promotions.list({ product_id: productId, locale })).list;
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return [];
	}
}
