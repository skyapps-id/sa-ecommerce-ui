import { accountApi, adminAuthApi, authApi } from './auth';
import { adminBannersApi, bannersApi } from './banners';
import { cartsApi } from './carts';
import { adminCategoriesApi, categoriesApi } from './categories';
import { createRequest, type ClientOptions } from './client';
import { adminProductsApi, adminUploadsApi, productsApi } from './products';
import { regionsApi } from './regions';

export { ApiError, codeMessage, ERROR_MESSAGES, errorMessage, fieldErrors } from './errors';
export { qs, type ClientOptions } from './client';
export * from './money';
export * from './locale';
export type * from './types';

/** One typed client per environment: server load, browser, tests. */
export function createApi(opts: ClientOptions) {
	const request = createRequest(opts);
	return {
		categories: categoriesApi(request),
		products: productsApi(request),
		auth: authApi(request),
		account: accountApi(request),
		regions: regionsApi(request),
		carts: cartsApi(request),
		banners: bannersApi(request),
		admin: {
			auth: adminAuthApi(request),
			categories: adminCategoriesApi(request),
			products: adminProductsApi(request),
			uploads: adminUploadsApi(request),
			banners: adminBannersApi(request)
		}
	};
}

export type Api = ReturnType<typeof createApi>;
