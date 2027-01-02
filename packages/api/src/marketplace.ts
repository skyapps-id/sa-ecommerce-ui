import type { Request } from './client';
import type {
	MarketplaceApp,
	MarketplaceAppInput,
	MarketplaceConnectInput,
	MarketplaceListingQuery,
	MarketplaceListings,
	MarketplaceMapInput,
	MarketplaceOrder,
	MarketplaceOrderQuery,
	MarketplaceOrders,
	MarketplaceReturnInput,
	MarketplaceShop,
	MarketplaceShopInput,
	MarketplaceWallet,
	MarketplaceWalletBookInput,
	MarketplaceWalletEntry,
	MarketplaceWalletQuery
} from './types';

const enc = encodeURIComponent;

/** The store's shops on Shopee: their products and orders (server RFC 0031). */
export function adminMarketplaceApi(request: Request) {
	const base = '/v1/admin/marketplace';
	const shop = (id: string, action = '') => `${base}/shops/${enc(id)}${action}`;
	return {
		app: () => request<MarketplaceApp>(`${base}/app`),
		/** A key left out is kept. */
		saveApp: (input: MarketplaceAppInput) =>
			request<MarketplaceApp>(`${base}/app`, { method: 'PUT', body: input }),
		/** Gives the Shopee page where the shop's owner says yes. */
		connect: (input: MarketplaceConnectInput) =>
			request<{ url: string }>(`${base}/connect`, { method: 'POST', body: input }),
		shops: () => request<MarketplaceShop[]>(`${base}/shops`),
		saveShop: (id: string, input: MarketplaceShopInput) =>
			request<MarketplaceShop>(shop(id), { method: 'PUT', body: input }),
		disconnect: (id: string) =>
			request<MarketplaceShop>(shop(id, '/disconnect'), { method: 'POST' }),
		/** Reads products and orders again; the shop is `syncing` until that is done. */
		sync: (id: string) => request<MarketplaceShop>(shop(id, '/sync'), { method: 'POST' }),
		/** Gives products without a Shopee link the one of their listing. */
		fillLinks: (id: string) => request<{ filled: number }>(shop(id, '/links'), { method: 'POST' }),
		listings: (query?: MarketplaceListingQuery) =>
			request<MarketplaceListings>(`${base}/listings`, { query }),
		mapListing: (id: string, input: MarketplaceMapInput) =>
			request<unknown>(`${base}/listings/${enc(id)}/variant`, { method: 'PUT', body: input }),
		orders: (query?: MarketplaceOrderQuery) =>
			request<MarketplaceOrders>(`${base}/orders`, { query }),
		order: (id: string) => request<MarketplaceOrder>(`${base}/orders/${enc(id)}`),
		/** Reads it from Shopee now. */
		refreshOrder: (id: string) =>
			request<MarketplaceOrder>(`${base}/orders/${enc(id)}/refresh`, { method: 'POST' }),
		returnGoods: (id: string, input: MarketplaceReturnInput) =>
			request<MarketplaceOrder>(`${base}/orders/${enc(id)}/returns`, {
				method: 'POST',
				body: input
			}),
		/** What moved the balance at Shopee, and how the books compare. */
		wallet: (query?: MarketplaceWalletQuery) =>
			request<MarketplaceWallet>(`${base}/wallet`, { query }),
		bookWallet: (id: string, input: MarketplaceWalletBookInput) =>
			request<MarketplaceWalletEntry>(`${base}/wallet/${enc(id)}/book`, {
				method: 'POST',
				body: input
			}),
		/** Leaves it out of the books. */
		ignoreWallet: (id: string) =>
			request<MarketplaceWalletEntry>(`${base}/wallet/${enc(id)}/ignore`, { method: 'POST' })
	};
}
