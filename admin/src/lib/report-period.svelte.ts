import { periodRange, type Period } from './finance';
import { todayJakarta } from './stock';

export type ReportPeriodKind = Exclude<Period, 'all'> | 'fiscalYear' | 'custom';

/** The period chosen on the reports; it stays when switching tabs. */
export const reportPeriod = $state<{ kind: ReportPeriodKind; from: string; to: string }>({
	kind: 'month',
	...periodRange('month', todayJakarta())
});
