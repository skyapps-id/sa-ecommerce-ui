import { categoriesApi } from './categories';
import { createRequest, type ClientOptions } from './client';

export { ApiError, ERROR_MESSAGES, errorMessage } from './errors';
export { qs, type ClientOptions } from './client';
export type * from './types';

/** One typed client per environment: server load, browser, tests. */
export function createApi(opts: ClientOptions) {
	const request = createRequest(opts);
	return {
		categories: categoriesApi(request)
	};
}

export type Api = ReturnType<typeof createApi>;
