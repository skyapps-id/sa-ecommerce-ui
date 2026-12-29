import type { ExpenseTotal, ProfitFigures, ReportPeriod } from '@sa-ecommerce/api';

/** Each is a page under /reports and a key of the reports messages. */
export const REPORTS = ['profit', 'payables', 'gateway', 'stock', 'purchases'] as const;
export type ReportKey = (typeof REPORTS)[number];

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
