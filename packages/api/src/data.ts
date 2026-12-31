import type { Request } from './client';
import type { BackupList, DataJob, PurgeInput, PurgePreview } from './types';

/** Backups and deleting data, for the Owner alone (server RFC 0025). */
export function adminDataApi(request: Request) {
	return {
		/** Ask again while job.status is 'running'. */
		backups: () => request<BackupList>('/v1/admin/data/backups'),
		backup: () => request<DataJob>('/v1/admin/data/backups', { method: 'POST' }),
		removeBackup: (name: string) =>
			request<{ message: string }>(`/v1/admin/data/backups/${encodeURIComponent(name)}`, {
				method: 'DELETE'
			}),
		preview: () => request<PurgePreview>('/v1/admin/data/purge', { timeoutMs: 60_000 }),
		/** Goes on after the answer: a backup first, then all or nothing is deleted. */
		purge: (input: PurgeInput) =>
			request<DataJob>('/v1/admin/data/purge', { method: 'POST', body: input }),
		/** To where new images go; the progress is in the job of backups(). */
		moveImages: () => request<DataJob>('/v1/admin/data/images/move', { method: 'POST' })
	};
}
