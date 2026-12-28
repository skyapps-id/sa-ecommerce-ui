import { adminCategoriesApi, categoriesApi } from './categories';
import { createRequest, type ClientOptions } from './client';
import { adminProductsApi, adminUploadsApi, productsApi } from './products';

export { ApiError, ERROR_MESSAGES, errorMessage, fieldErrors } from './errors';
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
		admin: {
			categories: adminCategoriesApi(request),
			products: adminProductsApi(request),
			uploads: adminUploadsApi(request)
		}
	};
}

export type Api = ReturnType<typeof createApi>;
