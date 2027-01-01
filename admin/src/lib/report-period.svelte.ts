import type { SalesChannel } from '@sa-ecommerce/api';
import { BranchFilter } from './branch-filter.svelte';
import { periodRange } from './finance';
import { todayJakarta } from './stock';

/** The period chosen on the reports; it stays when switching tabs. */
export const reportPeriod = $state(periodRange('month', todayJakarta()));

/** The branch chosen on the reports; it stays the same way. */
export const reportBranch = new BranchFilter();

/** Online or store sales only, on the reports that have both. */
export const reportChannel = $state<{ value: SalesChannel }>({ value: '' });
