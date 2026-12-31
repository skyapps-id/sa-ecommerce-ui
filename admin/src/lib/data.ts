import type { Locale, PurgeCount, PurgeScope } from '@sa-ecommerce/api';

/** Object storage by the server's ID for it. */
export const STORAGE_NAMES: Record<string, string> = {
	s3: 'Amazon S3',
	gcs: 'Google Cloud Storage',
	wasabi: 'Wasabi',
	r2: 'Cloudflare R2',
	s3compatible: 'S3-compatible'
};

/** "12,4 MB"; the sizes of backups, so never less than KB. */
export function formatBytes(bytes: number, locale: Locale): string {
	const units = ['KB', 'MB', 'GB', 'TB'];
	let n = bytes / 1024;
	let i = 0;
	while (n >= 1000 && i < units.length - 1) {
		n /= 1024;
		i++;
	}
	const text = n.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US', {
		maximumFractionDigits: n < 100 && i > 0 ? 1 : 0
	});
	return `${text} ${units[i]}`;
}

const MASTER: PurgeCount['key'][] = ['products', 'customers', 'suppliers', 'promotions'];

/** What a purge of this scope deletes; things there are none of are left out. */
export const purged = (counts: PurgeCount[], scope: PurgeScope): PurgeCount[] =>
	counts.filter((c) => c.rows > 0 && (scope === 'all' || !MASTER.includes(c.key)));
