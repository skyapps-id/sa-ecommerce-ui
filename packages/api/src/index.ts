import { accountApi, adminAuthApi, authApi } from './auth';
import { adminBranchesApi } from './branches';
import { adminBannersApi, bannersApi } from './banners';
import { cartsApi } from './carts';
import { adminCustomersApi } from './customers';
import { adminDataApi } from './data';
import { adminStorageApi } from './storage';
import { adminDeliveryApi } from './delivery';
import { adminCategoriesApi, categoriesApi } from './categories';
import { adminFlashSalesApi, flashSalesApi } from './flashsales';
import { createRequest, type ClientOptions } from './client';
import { adminMailApi } from './mail';
import { adminOrdersApi, adminSettingsApi, checkoutApi, ordersApi } from './orders';
import { adminProductsApi, adminUploadsApi, productsApi } from './products';
import { adminPromotionsApi, promotionsApi } from './promotions';
import { regionsApi } from './regions';
import { adminReportsApi } from './reports';
import { adminReviewsApi, reviewsApi } from './reviews';
import { storeApi } from './store';
import { adminReceivablesApi } from './receivables';
import { adminStoreSalesApi } from './storesales';
import { adminAuditApi, adminRolesApi, adminUsersApi } from './users';
import { adminImportsApi } from './imports';
import { adminInventoryApi, adminStockDocsApi } from './inventory';
import { adminFinanceApi } from './finance';
import { adminIntegrationsApi } from './integrations';
import { adminLedgerApi } from './ledger';
import { adminMarketplaceApi } from './marketplace';
import { adminCashApi, adminPurchasingApi } from './purchasing';

export { ApiError, codeMessage, ERROR_MESSAGES, errorMessage, fieldErrors } from './errors';
export { qs, type ClientOptions } from './client';
export * from './money';
export * from './locale';
export * from './payment-methods';
export * from './promotion-text';
export * from './shops';
export * from './theme';
export type * from './types';

/** One typed client per environment: server load, browser, tests. */
export function createApi(opts: ClientOptions) {
	const request = createRequest(opts);
	return {
		store: storeApi(request),
		categories: categoriesApi(request),
		products: productsApi(request),
		auth: authApi(request),
		account: accountApi(request),
		regions: regionsApi(request),
		carts: cartsApi(request),
		banners: bannersApi(request),
		flashSales: flashSalesApi(request),
		promotions: promotionsApi(request),
		checkout: checkoutApi(request),
		orders: ordersApi(request),
		reviews: reviewsApi(request),
		admin: {
			auth: adminAuthApi(request),
			categories: adminCategoriesApi(request),
			products: adminProductsApi(request),
			uploads: adminUploadsApi(request),
			imports: adminImportsApi(request),
			branches: adminBranchesApi(request),
			banners: adminBannersApi(request),
			settings: adminSettingsApi(request),
			integrations: adminIntegrationsApi(request),
			mail: adminMailApi(request),
			orders: adminOrdersApi(request),
			delivery: adminDeliveryApi(request),
			customers: adminCustomersApi(request),
			reviews: adminReviewsApi(request),
			flashSales: adminFlashSalesApi(request),
			promotions: adminPromotionsApi(request),
			reports: adminReportsApi(request),
			inventory: adminInventoryApi(request),
			stockDocs: adminStockDocsApi(request),
			cash: adminCashApi(request),
			finance: adminFinanceApi(request),
			ledger: adminLedgerApi(request),
			purchasing: adminPurchasingApi(request),
			storeSales: adminStoreSalesApi(request),
			receivables: adminReceivablesApi(request),
			marketplace: adminMarketplaceApi(request),
			users: adminUsersApi(request),
			roles: adminRolesApi(request),
			audit: adminAuditApi(request),
			data: adminDataApi(request),
			storage: adminStorageApi(request)
		}
	};
}

export type Api = ReturnType<typeof createApi>;
