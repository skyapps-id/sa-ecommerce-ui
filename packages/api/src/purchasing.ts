import type { Request } from './client';
import type {
	CashAccount,
	CashAccountInput,
	CashEntry,
	CashEntryQuery,
	ListResult,
	Payables,
	Purchase,
	PurchaseInput,
	PurchaseQuery,
	PurchaseReturn,
	PurchaseReturnInput,
	PurchaseReturnSummary,
	PurchaseSummary,
	StockDocQuery,
	Supplier,
	SupplierInput,
	SupplierPayment,
	SupplierPaymentInput,
	SupplierPaymentQuery,
	SupplierQuery,
	TaxSettings
} from './types';

const enc = encodeURIComponent;

/** Cash & bank accounts and their cash book (server RFC 0012 §1–2). */
export function adminCashApi(request: Request) {
	const one = (id: string) => `/v1/admin/cash-accounts/${enc(id)}`;
	return {
		list: (query?: { active?: boolean }) =>
			request<CashAccount[]>('/v1/admin/cash-accounts', { query }),
		create: (input: CashAccountInput) =>
			request<CashAccount>('/v1/admin/cash-accounts', { method: 'POST', body: input }),
		update: (id: string, input: CashAccountInput) =>
			request<CashAccount>(one(id), { method: 'PUT', body: input }),
		setActive: (id: string, isActive: boolean) =>
			request<CashAccount>(`${one(id)}/active`, { method: 'PUT', body: { is_active: isActive } }),
		entries: (id: string, query?: CashEntryQuery) =>
			request<ListResult<CashEntry>>(`${one(id)}/entries`, { query })
	};
}

/** Purchasing (server RFC 0011): suppliers, purchases, payables, payments, returns. */
export function adminPurchasingApi(request: Request) {
	const sup = (id: string) => `/v1/admin/suppliers/${enc(id)}`;
	const pur = (id: string) => `/v1/admin/purchases/${enc(id)}`;
	const ret = (id: string) => `/v1/admin/purchase-returns/${enc(id)}`;
	const pay = (id: string) => `/v1/admin/supplier-payments/${enc(id)}`;
	return {
		tax: () => request<TaxSettings>('/v1/admin/settings/tax'),
		saveTax: (input: TaxSettings) =>
			request<TaxSettings>('/v1/admin/settings/tax', { method: 'PUT', body: input }),

		suppliers: {
			list: (query?: SupplierQuery) =>
				request<ListResult<Supplier>>('/v1/admin/suppliers', { query }),
			get: (id: string) => request<Supplier>(sup(id)),
			create: (input: SupplierInput) =>
				request<Supplier>('/v1/admin/suppliers', { method: 'POST', body: input }),
			update: (id: string, input: SupplierInput) =>
				request<Supplier>(sup(id), { method: 'PUT', body: input }),
			setActive: (id: string, isActive: boolean) =>
				request<Supplier>(`${sup(id)}/active`, { method: 'PUT', body: { is_active: isActive } }),
			remove: (id: string) => request<{ message: string }>(sup(id), { method: 'DELETE' })
		},

		purchases: {
			list: (query?: PurchaseQuery) =>
				request<ListResult<PurchaseSummary>>('/v1/admin/purchases', { query }),
			get: (id: string) => request<Purchase>(pur(id)),
			/** Prices a purchase exactly as posting would, without saving. */
			calculate: (input: PurchaseInput) =>
				request<Purchase>('/v1/admin/purchases/calculate', { method: 'POST', body: input }),
			create: (input: PurchaseInput) =>
				request<Purchase>('/v1/admin/purchases', { method: 'POST', body: input }),
			update: (id: string, input: PurchaseInput) =>
				request<Purchase>(pur(id), { method: 'PUT', body: input }),
			post: (id: string) => request<Purchase>(`${pur(id)}/post`, { method: 'POST' }),
			cancel: (id: string) => request<Purchase>(`${pur(id)}/cancel`, { method: 'POST' }),
			void: (id: string, reason: string) =>
				request<Purchase>(`${pur(id)}/void`, { method: 'POST', body: { reason } }),
			remove: (id: string) => request<{ message: string }>(pur(id), { method: 'DELETE' })
		},

		payables: () => request<Payables>('/v1/admin/payables'),
		payments: {
			list: (query?: SupplierPaymentQuery) =>
				request<ListResult<SupplierPayment>>('/v1/admin/supplier-payments', { query }),
			get: (id: string) => request<SupplierPayment>(pay(id)),
			create: (input: SupplierPaymentInput) =>
				request<SupplierPayment>('/v1/admin/supplier-payments', { method: 'POST', body: input }),
			void: (id: string, reason: string) =>
				request<SupplierPayment>(`${pay(id)}/void`, { method: 'POST', body: { reason } })
		},

		returns: {
			list: (query?: StockDocQuery) =>
				request<ListResult<PurchaseReturnSummary>>('/v1/admin/purchase-returns', { query }),
			get: (id: string) => request<PurchaseReturn>(ret(id)),
			create: (input: PurchaseReturnInput) =>
				request<PurchaseReturn>('/v1/admin/purchase-returns', { method: 'POST', body: input }),
			update: (id: string, input: PurchaseReturnInput) =>
				request<PurchaseReturn>(ret(id), { method: 'PUT', body: input }),
			post: (id: string) => request<PurchaseReturn>(`${ret(id)}/post`, { method: 'POST' }),
			cancel: (id: string) => request<PurchaseReturn>(`${ret(id)}/cancel`, { method: 'POST' }),
			remove: (id: string) => request<{ message: string }>(ret(id), { method: 'DELETE' })
		}
	};
}
