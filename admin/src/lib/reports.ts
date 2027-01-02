import type {
	ExpenseTotal,
	ProfitFigures,
	ReportColumn,
	ReportGroup,
	ReportPeriod,
	StorePayment
} from '@sa-ecommerce/api';
import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';
import type { Messages } from './i18n/index';
import { providerName } from './finance';
import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
import { formatDate, formatQty } from './stock';

/** Each is a page under /reports and a key of the reports messages. */
export const REPORTS = ['profit', 'payables', 'gateway', 'stock', 'purchases'] as const;
export type ReportKey = (typeof REPORTS)[number];

/** Reports the server builds as one table; their page is /reports/<code>. */
export type TableReportCode = keyof Messages['reports']['tables'];

export const REPORT_GROUPINGS: ReportGroup[] = ['day', 'week', 'month'];

const NUMERIC: ReportColumn['type'][] = ['int', 'qty', 'money', 'percent', 'rating', 'duration'];
export const isNumeric = (c: ReportColumn) => NUMERIC.includes(c.type);

/** One value of a table report as text; "-" when there is none. */
export function reportCell(
	type: ReportColumn['type'],
	value: string | undefined,
	m: Messages,
	locale: 'id' | 'en',
	group: ReportGroup = 'day'
): string {
	if (!value) return '-';
	switch (type) {
		case 'money':
			return formatRupiah(value);
		case 'int':
		case 'qty':
			return formatQty(value, locale);
		case 'percent':
			return `${formatQty(value, locale)}%`;
		case 'rating':
			return formatQty(value, locale);
		case 'duration':
			return formatMinutes(Number(value), m);
		case 'date':
			return formatDate(value, locale);
		case 'datetime':
			return formatDateTime(value, locale);
		case 'period':
			if (group === 'month') {
				return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
					month: 'long',
					year: 'numeric',
					timeZone: 'UTC'
				}).format(new Date(value));
			}
			return group === 'week'
				? m.reports.weekOf(formatDate(value, locale))
				: formatDate(value, locale);
		case 'status':
			return m.orders.status[value as keyof Messages['orders']['status']] ?? value;
		case 'provider':
			return m.reports.channels[value] ?? providerName(value);
		case 'method':
			return (
				m.storeSales.methods[value as StorePayment] ??
				m.reports.channels[value] ??
				m.purchasing.methods[value as keyof Messages['purchasing']['methods']] ??
				value
			);
		case 'reason':
			return m.stock.reasons[value as keyof Messages['stock']['reasons']] ?? value;
		case 'settlement':
			return (
				m.purchaseReturns.settlements[value as keyof Messages['purchaseReturns']['settlements']] ??
				value
			);
		case 'channel':
			return m.reports.channels[value] ?? value;
		case 'payout':
			return m.reports.payoutStates[value] ?? value;
		case 'cash_kind':
			return m.cash.entryTypes[value] ?? value;
		default:
			return value;
	}
}

/** Where a number in a sales report opens: an order, or the store or Shopee sale it is of. */
export const saleHref = (number: string, channel?: string): string =>
	channel === 'store' || channel === 'store_return'
		? `/store-sales?search=${encodeURIComponent(number)}`
		: channel === 'shopee' || channel === 'shopee_return'
			? `/marketplace/orders?search=${encodeURIComponent(number)}`
			: `/orders/${encodeURIComponent(number)}`;

/** 95 -> "1 jam 35 mnt", 3000 -> "2 hari 2 jam": the two biggest units. */
export function formatMinutes(minutes: number, m: Messages): string {
	const u = m.reports.duration;
	if (minutes < 60) return u.minutes(minutes);
	const hours = Math.floor(minutes / 60);
	const [big, small] =
		hours < 24
			? [u.hours(hours), minutes % 60 && u.minutes(minutes % 60)]
			: [u.days(Math.floor(hours / 24)), hours % 24 && u.hours(hours % 24)];
	return small ? `${big} ${small}` : big;
}

/** Reports grouped by day, week or month, and what they start with. */
export const GROUPED: Partial<Record<TableReportCode, ReportGroup>> = {
	'sales-summary': 'day',
	'customers-retention': 'month',
	'loyalty-points': 'month'
};
/** Online and store sales together, or one of them. */
export const CHANNELED: TableReportCode[] = [
	'sales-summary',
	'sales-transactions',
	'sales-by-product',
	'sales-by-category',
	'sales-by-branch',
	'sales-by-hour',
	'sales-by-method',
	'sales-cancelled'
];
/** As of now: no period to choose. */
export const SNAPSHOTS: TableReportCode[] = [
	'receivable-aging',
	'stock-low',
	'stock-expiry',
	'loyalty-tiers'
];
/** As of one day. */
export const AS_OF: TableReportCode[] = ['stock-as-of'];

/** The server's limit: a leap year (RFC 0014). */
export const MAX_REPORT_DAYS = 366;

/** Both dates are set, in order, and not too far apart. */
export function validPeriod({ from, to }: ReportPeriod): boolean {
	const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
	return days >= 1 && days <= MAX_REPORT_DAYS;
}

/** part as a percentage of whole with at most one decimal, "12,5"; null without a positive whole. */
export function percentOf(part: string, whole: string, locale: 'id' | 'en'): string | null {
	const w = Number(whole);
	if (!(w > 0)) return null;
	return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
		maximumFractionDigits: 1
	}).format((Number(part) / w) * 100);
}

export const isZero = (amount: string) => Number(amount) === 0;

/** A cost shown as a deduction: "5000" -> "-5000"; zero stays zero. */
export function deduct(amount: string): string {
	if (isZero(amount)) return '0';
	return amount.startsWith('-') ? amount.slice(1) : `-${amount}`;
}

/** What was booked as paid to couriers. */
export const courierCost = (f: ProfitFigures): string =>
	f.expense_categories.find((e: ExpenseTotal) => e.system_key === 'courier')?.amount ?? '0';
