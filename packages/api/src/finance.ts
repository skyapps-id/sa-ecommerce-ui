import type { Request } from './client';
import type {
	BankReconciliation,
	BankReconciliationInput,
	CashEntry,
	CashTransaction,
	CashTransactionAccount,
	CashTransactionInput,
	CashTransactionQuery,
	ClearingOutstanding,
	ClearingPending,
	ClearingSettlement,
	ClearingSettlementInput,
	ExpenseCategory,
	ExpenseCategoryInput,
	ListResult,
	PaymentChannel,
	PaymentChannelInput,
	ReconciliationAdjustInput,
	ReconciliationTickInput
} from './types';

const enc = encodeURIComponent;

/** Cash transactions, gateway payouts and bank reconciliation (server RFC 0012 §3–7). */
export function adminFinanceApi(request: Request) {
	const tx = (id: string) => `/v1/admin/cash-transactions/${enc(id)}`;
	const po = (id: string) => `/v1/admin/clearing-settlements/${enc(id)}`;
	const rec = (id: string) => `/v1/admin/bank-reconciliations/${enc(id)}`;
	const post = <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body });
	return {
		categories: {
			list: (query?: { active?: boolean }) =>
				request<ExpenseCategory[]>('/v1/admin/expense-categories', { query }),
			create: (input: ExpenseCategoryInput) =>
				post<ExpenseCategory>('/v1/admin/expense-categories', input),
			update: (id: string, input: ExpenseCategoryInput) =>
				request<ExpenseCategory>(`/v1/admin/expense-categories/${enc(id)}`, {
					method: 'PUT',
					body: input
				})
		},
		transactions: {
			list: (query?: CashTransactionQuery) =>
				request<ListResult<CashTransaction>>('/v1/admin/cash-transactions', { query }),
			accounts: () => request<CashTransactionAccount[]>('/v1/admin/cash-transactions/accounts'),
			get: (id: string) => request<CashTransaction>(tx(id)),
			create: (input: CashTransactionInput) =>
				post<CashTransaction>('/v1/admin/cash-transactions', input),
			void: (id: string, reason: string) => post<CashTransaction>(`${tx(id)}/void`, { reason })
		},
		channels: {
			list: () => request<PaymentChannel[]>('/v1/admin/payment-channels'),
			update: (id: string, input: PaymentChannelInput) =>
				request<PaymentChannel>(`/v1/admin/payment-channels/${enc(id)}`, {
					method: 'PUT',
					body: input
				})
		},
		payouts: {
			outstanding: () => request<ClearingOutstanding[]>('/v1/admin/clearing/outstanding'),
			pending: (query: { provider: string; channel_id?: string }) =>
				request<ClearingPending>('/v1/admin/clearing/pending', { query }),
			list: (query?: {
				provider?: string;
				status?: ClearingSettlement['status'][];
				page?: number;
				limit?: number;
			}) => request<ListResult<ClearingSettlement>>('/v1/admin/clearing-settlements', { query }),
			get: (id: string) => request<ClearingSettlement>(po(id)),
			create: (input: ClearingSettlementInput) =>
				post<ClearingSettlement>('/v1/admin/clearing-settlements', input),
			cancel: (id: string, reason: string) =>
				post<ClearingSettlement>(`${po(id)}/cancel`, { reason })
		},
		reconciliations: {
			list: (query?: {
				cash_account_id?: string;
				status?: BankReconciliation['status'][];
				page?: number;
				limit?: number;
			}) => request<ListResult<BankReconciliation>>('/v1/admin/bank-reconciliations', { query }),
			get: (id: string) => request<BankReconciliation>(rec(id)),
			create: (input: BankReconciliationInput) =>
				post<BankReconciliation>('/v1/admin/bank-reconciliations', input),
			update: (id: string, input: BankReconciliationInput) =>
				request<BankReconciliation>(rec(id), { method: 'PUT', body: input }),
			remove: (id: string) => request<{ message: string }>(rec(id), { method: 'DELETE' }),
			entries: (id: string, query?: { page?: number; limit?: number }) =>
				request<ListResult<CashEntry>>(`${rec(id)}/entries`, { query }),
			tick: (id: string, input: ReconciliationTickInput) =>
				post<BankReconciliation>(`${rec(id)}/tick`, input),
			adjust: (id: string, input: ReconciliationAdjustInput) =>
				post<BankReconciliation>(`${rec(id)}/adjust`, input),
			complete: (id: string) => post<BankReconciliation>(`${rec(id)}/complete`),
			reopen: (id: string) => post<BankReconciliation>(`${rec(id)}/reopen`)
		}
	};
}
