const LIMIT = 6;
// Per user: a shop computer is shared.
const key = (adminId: string) => `admin-recent-reports:${adminId}`;

/** The stored list; empty when nothing valid is there. */
export function parseRecent(stored: string | null): string[] {
	try {
		const list: unknown = JSON.parse(stored ?? '');
		if (Array.isArray(list)) return list.filter((h) => typeof h === 'string').slice(0, LIMIT);
	} catch {
		// Nothing stored yet, or not ours.
	}
	return [];
}

/** The list with this one in front, once. */
export const withRecent = (list: string[], href: string): string[] =>
	[href, ...list.filter((h) => h !== href)].slice(0, LIMIT);

/** The links of the reports this user opened last in this browser, the latest first. */
export const recentReports = (adminId: string): string[] =>
	parseRecent(localStorage.getItem(key(adminId)));

export function rememberReport(adminId: string, href: string) {
	localStorage.setItem(key(adminId), JSON.stringify(withRecent(recentReports(adminId), href)));
}
