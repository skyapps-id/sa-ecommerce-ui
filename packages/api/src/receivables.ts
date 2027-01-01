import type { Request } from './client';
import type {
	BuyerDebt,
	ListResult,
	ReceivablePayment,
	ReceivablePaymentInput,
	ReceivablePaymentQuery,
	Receivables,
	StoreBuyer,
	StoreBuyerInput
} from './types';

const enc = encodeURIComponent;

/** Buyers known in the stores, what they owe and pay later (server RFC 0029). */
export function adminReceivablesApi(request: Request) {
	const buyers = '/v1/admin/store-buyers';
	const payments = '/v1/admin/receivable-payments';
	return {
		list: () => request<Receivables>('/v1/admin/receivables'),
		/** A buyer with the sales they still owe, first due first. */
		debt: (buyerId: string) => request<BuyerDebt>(`/v1/admin/receivables/${enc(buyerId)}`),
		buyers: {
			list: (query?: { search?: string; active?: boolean; page?: number; limit?: number }) =>
				request<ListResult<StoreBuyer>>(buyers, { query }),
			create: (input: StoreBuyerInput) =>
				request<StoreBuyer>(buyers, { method: 'POST', body: input }),
			update: (id: string, input: StoreBuyerInput) =>
				request<StoreBuyer>(`${buyers}/${enc(id)}`, { method: 'PUT', body: input })
		},
		payments: {
			list: (query?: ReceivablePaymentQuery) =>
				request<ListResult<ReceivablePayment>>(payments, { query }),
			get: (id: string) => request<ReceivablePayment>(`${payments}/${enc(id)}`),
			create: (input: ReceivablePaymentInput) =>
				request<ReceivablePayment>(payments, { method: 'POST', body: input }),
			void: (id: string, reason: string) =>
				request<ReceivablePayment>(`${payments}/${enc(id)}/void`, {
					method: 'POST',
					body: { reason }
				})
		}
	};
}
