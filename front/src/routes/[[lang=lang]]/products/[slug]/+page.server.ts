import { error, fail, redirect } from '@sveltejs/kit';
import {
	ApiError,
	type ListResult,
	type Locale,
	type PublicProduct,
	type PublicProductSummary,
	type PublicReview
} from '@sa-ecommerce/api';
import { REVIEWS_PER_PAGE } from '#lib/review.js';
import { catalogApi, serverApi } from '#lib/server/api.js';
import { storePromotions } from '#lib/server/promotions.js';
import { cartApi } from '#lib/server/cart.js';
import { text } from '#lib/forms.js';
import { alternatesFromSlugs, localeFromParam, localizePath } from '#lib/i18n/index.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { fetch, params, setHeaders } = event;
	const locale = localeFromParam(params.lang);
	let product: PublicProduct;
	try {
		product = await catalogApi(event).products.getBySlug(params.slug, locale);
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) error(404, 'Product not found');
		if (e instanceof ApiError) error(503, 'The store is unavailable');
		throw e;
	}
	const alternates = alternatesFromSlugs('/products/', product.slugs);
	// A slug from another language moves to this language's slug.
	if (product.slug !== params.slug) redirect(301, alternates[locale]);

	// Short cache: stock changes, but a minute of staleness is fine for crawlers.
	setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
	const [reviews, related, promotions] = await Promise.all([
		firstReviews(fetch, product),
		relatedProducts(event, product.id, locale),
		product.shop_only ? [] : storePromotions(fetch, locale, product.id)
	]);
	return { product, alternates, reviews, related, promotions };
};

/** Products like this one; the page still opens when they cannot be read. */
async function relatedProducts(
	event: Parameters<typeof catalogApi>[0],
	id: string,
	locale: Locale
): Promise<PublicProductSummary[]> {
	try {
		return (await catalogApi(event).products.related(id, locale)).list;
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return [];
	}
}

/** The newest reviews; the page still opens when they cannot be read. */
async function firstReviews(
	fetch: typeof globalThis.fetch,
	product: PublicProduct
): Promise<ListResult<PublicReview>> {
	if (product.rating?.count) {
		try {
			return await serverApi(fetch).reviews.list(product.id, { limit: REVIEWS_PER_PAGE });
		} catch (e) {
			if (!(e instanceof ApiError)) throw e;
		}
	}
	return { list: [], pagination: { page: 1, limit: REVIEWS_PER_PAGE, has_more: false } };
}

export const actions: Actions = {
	/** Add to cart; "Beli Sekarang" (buy) goes on to the cart. */
	add: async (event) => {
		const data = await event.request.formData();
		const variantId = text(data, 'variant_id');
		const quantity = Number(text(data, 'quantity')) || 1;
		const locale = localeFromParam(event.params.lang);
		try {
			await cartApi(event, locale).add(variantId, quantity);
		} catch (e) {
			if (!(e instanceof ApiError)) throw e;
			return fail(e.status >= 400 && e.status < 500 ? e.status : 503, {
				variantId,
				code: e.code,
				details: e.details ?? {}
			});
		}
		if (data.has('buy')) redirect(303, localizePath('/cart', locale));
		return { added: { variantId, quantity, at: Date.now() } };
	}
};
