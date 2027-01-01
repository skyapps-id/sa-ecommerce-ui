import type { Request } from './client';
import type {
	GatewayFeeReport,
	PayableAgingReport,
	ProfitReport,
	PurchaseReport,
	ReportGroup,
	ReportPeriod,
	SalesChannel,
	SalesReport,
	SalesReportDays,
	StockValueReport,
	TableReport
} from './types';

export function adminReportsApi(request: Request) {
	return {
		/** Sales over the last days, today included (WIB). */
		sales: (days: SalesReportDays = 7, channel: SalesChannel = '') =>
			request<SalesReport>('/v1/admin/reports/sales', {
				query: { days, channel: channel || undefined }
			}),
		// Server RFC 0014. Periods are business dates (WIB), both included, at most 366 days.
		profit: (query: ReportPeriod) =>
			request<ProfitReport>('/v1/admin/reports/profit', { query: { ...query } }),
		purchases: (query: ReportPeriod) =>
			request<PurchaseReport>('/v1/admin/reports/purchases', { query: { ...query } }),
		gatewayFees: (query: ReportPeriod) =>
			request<GatewayFeeReport>('/v1/admin/reports/gateway-fees', { query: { ...query } }),
		/** A report that is one table, by code; see the server's RFC 0014 §6. */
		table: (
			code: string,
			// all: every row at once, for a file.
			query: ReportPeriod & {
				group?: ReportGroup;
				channel?: SalesChannel;
				page?: number;
				all?: boolean;
			}
		) => request<TableReport>(`/v1/admin/reports/tables/${code}`, { query: { ...query } }),
		/** As of now. */
		stockValue: () => request<StockValueReport>('/v1/admin/reports/stock-value'),
		/** As of today. */
		payableAging: () => request<PayableAgingReport>('/v1/admin/reports/payable-aging')
	};
}
