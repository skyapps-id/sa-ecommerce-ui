import type { Request } from './client';
import type { Region } from './types';

const enc = encodeURIComponent;

/** Indonesian administrative regions (server RFC 0007); public and cacheable. */
export function regionsApi(request: Request) {
	return {
		provinces: () => request<{ list: Region[] }>('/v1/regions'),
		/** Cities of a province, districts of a city, villages of a district. */
		children: (code: string) => request<{ list: Region[] }>(`/v1/regions/${enc(code)}/children`)
	};
}
