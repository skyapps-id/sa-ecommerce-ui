import type { Request } from './client';
import type {
	AdjustmentInput,
	BatchRow,
	LedgerQuery,
	LedgerRow,
	ListResult,
	OpnameCountInput,
	OpnameInput,
	OpnameItem,
	QuickAdjustInput,
	StockAdjustment,
	StockDocQuery,
	StockDocSummary,
	StockList,
	StockListQuery,
	StockOpname,
	StockTransfer,
	TransferInput,
	Unit,
	UnitInput,
	Warehouse,
	WarehouseInput
} from './types';

const enc = encodeURIComponent;

/** The admin's stock module (server RFC 0010 §12). */
export function adminInventoryApi(request: Request) {
	return {
		/** Stock per variant, summed over all warehouses or the chosen ones. */
		stock: (query?: StockListQuery) => request<StockList>('/v1/admin/stock', { query }),
		/** Stock card: movements newest first, each with the cell's balance after it. */
		ledger: (query?: LedgerQuery) =>
			request<ListResult<LedgerRow>>('/v1/admin/stock-movements', { query }),
		/** Batches still holding stock, earliest expiry first. */
		batches: (variantId: string) =>
			request<BatchRow[]>(`/v1/admin/variants/${enc(variantId)}/batches`),
		/** The product page's "Atur stok": makes and posts a one-line adjustment. */
		quickAdjust: (variantId: string, input: QuickAdjustInput) =>
			request<StockAdjustment>(`/v1/admin/variants/${enc(variantId)}/stock-adjustments`, {
				method: 'POST',
				body: input
			}),

		/** Of the chosen branch; all: of every branch the user reaches. */
		warehouses: (query?: { all?: boolean }) =>
			request<Warehouse[]>('/v1/admin/warehouses', { query }),
		createWarehouse: (input: WarehouseInput) =>
			request<Warehouse>('/v1/admin/warehouses', { method: 'POST', body: input }),
		updateWarehouse: (id: string, input: WarehouseInput) =>
			request<Warehouse>(`/v1/admin/warehouses/${enc(id)}`, { method: 'PUT', body: input }),
		setWarehouseActive: (id: string, isActive: boolean) =>
			request<Warehouse>(`/v1/admin/warehouses/${enc(id)}/active`, {
				method: 'PUT',
				body: { is_active: isActive }
			}),
		setOnlineWarehouse: (id: string) =>
			request<Warehouse>(`/v1/admin/warehouses/${enc(id)}/online`, { method: 'POST' }),

		units: () => request<Unit[]>('/v1/admin/units'),
		createUnit: (input: UnitInput) =>
			request<Unit>('/v1/admin/units', { method: 'POST', body: input }),
		updateUnit: (id: string, input: UnitInput) =>
			request<Unit>(`/v1/admin/units/${enc(id)}`, { method: 'PUT', body: input })
	};
}

function docs<T, I>(request: Request, path: string) {
	const one = (id: string) => `${path}/${enc(id)}`;
	return {
		list: (query?: StockDocQuery) => request<ListResult<StockDocSummary>>(path, { query }),
		get: (id: string) => request<T>(one(id)),
		create: (input: I) => request<T>(path, { method: 'POST', body: input }),
		post: (id: string) => request<T>(`${one(id)}/post`, { method: 'POST' }),
		cancel: (id: string) => request<T>(`${one(id)}/cancel`, { method: 'POST' }),
		remove: (id: string) => request<{ message: string }>(one(id), { method: 'DELETE' })
	};
}

/** Stock documents: draft → posted / cancelled (server RFC 0010 §9). */
export function adminStockDocsApi(request: Request) {
	const adjustments = docs<StockAdjustment, AdjustmentInput>(
		request,
		'/v1/admin/stock-adjustments'
	);
	const transfers = docs<StockTransfer, TransferInput>(request, '/v1/admin/stock-transfers');
	const opnames = docs<StockOpname, OpnameInput>(request, '/v1/admin/stock-opnames');
	return {
		adjustments: {
			...adjustments,
			update: (id: string, input: AdjustmentInput) =>
				request<StockAdjustment>(`/v1/admin/stock-adjustments/${enc(id)}`, {
					method: 'PUT',
					body: input
				})
		},
		transfers: {
			...transfers,
			update: (id: string, input: TransferInput) =>
				request<StockTransfer>(`/v1/admin/stock-transfers/${enc(id)}`, {
					method: 'PUT',
					body: input
				})
		},
		opnames: {
			...opnames,
			/** Records counted quantities (replacing a recount) and drops lines. */
			count: (id: string, input: OpnameCountInput) =>
				request<StockOpname>(`/v1/admin/stock-opnames/${enc(id)}/counts`, {
					method: 'POST',
					body: input
				}),
			/** Items in the count's scope with their stock (at most 200). */
			items: (id: string, query?: { search?: string; uncounted?: boolean }) =>
				request<OpnameItem[]>(`/v1/admin/stock-opnames/${enc(id)}/items`, { query })
		}
	};
}
