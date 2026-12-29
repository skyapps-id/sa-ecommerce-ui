import type { Request } from './client';
import type { Locale } from './locale';
import type { PublicStore } from './types';

/** Store name, logo, contact and SEO defaults (server RFC 0013). */
export function storeApi(request: Request) {
	return {
		get: (locale?: Locale) => request<PublicStore>('/v1/store', { query: { locale } })
	};
}
