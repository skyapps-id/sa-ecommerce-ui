import { error } from '@sveltejs/kit';
import { id } from '#lib/i18n/id.js';
import type { TableReportCode } from '#lib/reports.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	if (!Object.hasOwn(id.reports.tables, params.code)) error(404, 'Not found');
	return { code: params.code as TableReportCode };
};
