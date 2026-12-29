import type { Request } from './client';
import type { SalesReport, SalesReportDays } from './types';

export function adminReportsApi(request: Request) {
	return {
		/** Sales over the last days, today included (WIB). */
		sales: (days: SalesReportDays = 7) =>
			request<SalesReport>('/v1/admin/reports/sales', { query: { days } })
	};
}
