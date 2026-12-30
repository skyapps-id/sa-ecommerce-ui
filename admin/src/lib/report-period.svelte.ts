import { periodRange } from './finance';
import { todayJakarta } from './stock';

/** The period chosen on the reports; it stays when switching tabs. */
export const reportPeriod = $state(periodRange('month', todayJakarta()));
