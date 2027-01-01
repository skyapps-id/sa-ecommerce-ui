import type { Request } from './client';
import type {
	CustomerDebt,
	ListResult,
	ReceivablePayment,
	ReceivablePaymentInput,
	ReceivablePaymentQuery,
	Receivables
} from './types';

const enc = encodeURIComponent;

/** What customers owe the stores and pay later (server RFC 0029). */
export function adminReceivablesApi(request: Request) {
	const payments = '/v1/admin/receivable-payments';
	return {
		list: () => request<Receivables>('/v1/admin/receivables'),
		/** A customer with the sales they still owe, first due first. */
		debt: (customerId: string) => request<CustomerDebt>(`/v1/admin/receivables/${enc(customerId)}`),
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
