import type { Request } from './client';
import type {
	CourierSettings,
	PaymentRoutes,
	PaymentRoutesInput,
	ProviderInput,
	ProviderList,
	ProviderTest,
	ShippingRoutes
} from './types';

/** Payment gateways and carriers the store is connected to (server RFC 0022 §5). */
export function adminIntegrationsApi(request: Request) {
	const base = '/v1/admin/settings';
	const path = (id: string, tail = '') => `${base}/providers/${encodeURIComponent(id)}${tail}`;
	return {
		providers: () => request<ProviderList>(`${base}/providers`),
		/** A secret left out is kept, an empty one removed. */
		save: (id: string, input: ProviderInput) =>
			request<ProviderList>(path(id), { method: 'PUT', body: input }),
		disconnect: (id: string) => request<ProviderList>(path(id), { method: 'DELETE' }),
		/** Asks the provider; saves nothing. */
		test: (id: string, input: ProviderInput) =>
			request<ProviderTest>(path(id, '/test'), { method: 'POST', body: input }),
		paymentRoutes: () => request<PaymentRoutes>(`${base}/payment-routes`),
		savePaymentRoutes: (input: PaymentRoutesInput) =>
			request<PaymentRoutes>(`${base}/payment-routes`, { method: 'PUT', body: input }),
		shippingRoutes: () => request<ShippingRoutes>(`${base}/shipping-routes`),
		saveShippingRoutes: (input: ShippingRoutes) =>
			request<ShippingRoutes>(`${base}/shipping-routes`, { method: 'PUT', body: input }),
		couriers: () => request<CourierSettings>(`${base}/couriers`),
		saveCouriers: (enabled_couriers: string[]) =>
			request<CourierSettings>(`${base}/couriers`, { method: 'PUT', body: { enabled_couriers } })
	};
}
