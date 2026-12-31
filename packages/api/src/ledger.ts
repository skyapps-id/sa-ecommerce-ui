import type { Request } from './client';
import type {
	AccountLedger,
	BalanceSheet,
	IncomeStatement,
	Journal,
	JournalInput,
	JournalList,
	JournalQuery,
	LedgerAccount,
	LedgerAccountInput,
	LedgerCashFlow,
	LedgerCloseCheck,
	LedgerLink,
	LedgerMonth,
	LedgerState,
	LedgerYear,
	ReportPeriod,
	TrialBalance
} from './types';

const enc = encodeURIComponent;
const BASE = '/v1/admin/ledger';

/** Chart of accounts, journals and financial statements (server RFC 0017). */
export function adminLedgerApi(request: Request) {
	const account = (id: string) => `${BASE}/accounts/${enc(id)}`;
	const journal = (id: string) => `${BASE}/journals/${enc(id)}`;
	const post = <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body });
	const put = <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body });
	return {
		state: () => request<LedgerState>(`${BASE}/state`),
		/** null turns bookkeeping off again, until it has started. */
		setStart: (start_date: string | null) => put<LedgerState>(`${BASE}/start`, { start_date }),
		/** 1 to 12; refused while a year is closed. */
		setFiscalMonth: (start_month: number) =>
			put<LedgerState>(`${BASE}/fiscal-year`, { start_month }),
		closeCheck: () => request<LedgerCloseCheck>(`${BASE}/close-check`),
		/** month is yyyy-mm. */
		close: (month: string) => post<LedgerState>(`${BASE}/close`, { month }),
		reopen: () => post<LedgerState>(`${BASE}/reopen`),
		/** Newest first; empty before bookkeeping starts. */
		years: () => request<LedgerYear[]>(`${BASE}/years`),
		closeYear: (year: number) => post<LedgerYear[]>(`${BASE}/years/${year}/close`),
		reopenYear: (year: number) => post<LedgerYear[]>(`${BASE}/years/${year}/reopen`),
		accounts: {
			list: () => request<LedgerAccount[]>(`${BASE}/accounts`),
			create: (input: LedgerAccountInput) => post<LedgerAccount>(`${BASE}/accounts`, input),
			update: (id: string, input: LedgerAccountInput) => put<LedgerAccount>(account(id), input),
			remove: (id: string) => request<{ message: string }>(account(id), { method: 'DELETE' }),
			entries: (id: string, query: ReportPeriod & { page?: number; limit?: number }) =>
				request<AccountLedger>(`${account(id)}/entries`, { query })
		},
		links: () => request<LedgerLink[]>(`${BASE}/links`),
		/** Moves an expense category to another account. */
		saveLink: (ref_id: string, account_id: string) =>
			put<LedgerLink[]>(`${BASE}/links`, { kind: 'expense_category', ref_id, account_id }),
		journals: {
			list: (query?: JournalQuery) => request<JournalList>(`${BASE}/journals`, { query }),
			get: (id: string) => request<Journal>(journal(id)),
			create: (input: JournalInput) => post<Journal>(`${BASE}/journals`, input),
			reverse: (id: string, reason: string) => post<Journal>(`${journal(id)}/reverse`, { reason })
		},
		trialBalance: (query: ReportPeriod) =>
			request<TrialBalance>(`${BASE}/trial-balance`, { query }),
		/** of: a branch's id, or "company" for what belongs to none. */
		incomeStatement: (query: ReportPeriod & { of?: string }) =>
			request<IncomeStatement>(`${BASE}/income-statement`, { query }),
		/** The last twelve, or those since the books began; oldest first. */
		months: () => request<LedgerMonth[]>(`${BASE}/months`),
		cashFlow: (query: ReportPeriod) => request<LedgerCashFlow>(`${BASE}/cash-flow`, { query }),
		balanceSheet: (date: string) =>
			request<BalanceSheet>(`${BASE}/balance-sheet`, { query: { date } })
	};
}
