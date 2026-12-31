import type { Request } from './client';
import type { Branch, BranchInput, ShippingSettings, ShippingSettingsInput } from './types';

const enc = encodeURIComponent;

/** Branches of the store, and how each ships (server RFC 0027). */
export function adminBranchesApi(request: Request) {
	const path = (id: string, action = '') => `/v1/admin/branches/${enc(id)}${action}`;
	return {
		/** Those the user reaches, the head office first. */
		list: () => request<Branch[]>('/v1/admin/branches'),
		get: (id: string) => request<Branch>(path(id)),
		/** Starts switched off: it first needs a shipping address and an online warehouse. */
		create: (input: BranchInput) =>
			request<Branch>('/v1/admin/branches', { method: 'POST', body: input }),
		update: (id: string, input: BranchInput) =>
			request<Branch>(path(id), { method: 'PUT', body: input }),
		setActive: (id: string, is_active: boolean) =>
			request<Branch>(path(id, '/active'), { method: 'PUT', body: { is_active } }),
		shipping: (id: string) => request<ShippingSettings>(path(id, '/shipping')),
		saveShipping: (id: string, input: ShippingSettingsInput) =>
			request<ShippingSettings>(path(id, '/shipping'), { method: 'PUT', body: input })
	};
}
