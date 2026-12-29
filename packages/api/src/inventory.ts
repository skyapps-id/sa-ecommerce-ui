import type { Request } from './client';
import type {
	ListResult,
	StockLedgerQuery,
	StockLedgerRow,
	StockList,
	StockListQuery
} from './types';

/** The admin's stock module; changing stock is adminProductsApi.adjustStock. */
export function adminInventoryApi(request: Request) {
	return {
		/** Every variant with its stock; counts are per level for the same search. */
		stock: (query?: StockListQuery) => request<StockList>('/v1/admin/stock', { query }),
		/** Every stock change, newest first, with the variant's stock right after it. */
		movements: (query?: StockLedgerQuery) =>
			request<ListResult<StockLedgerRow>>('/v1/admin/stock-movements', { query })
	};
}
