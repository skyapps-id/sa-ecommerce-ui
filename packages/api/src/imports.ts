import type { Request } from './client';
import type { ImportFields, ImportKind, ImportResult, ImportTemplate } from './types';

/** Two thousand products take a while. */
const TIMEOUT = 180_000;

/** Importing CSV files (server RFC 0024). id is the opname to fill; without it a new one is made. */
export function adminImportsApi(request: Request) {
	const path = (kind: ImportKind, id?: string) =>
		`/v1/admin/${kind}${id ? `/${encodeURIComponent(id)}` : ''}/import`;
	const send = (url: string, file: File, fields: ImportFields) => {
		const body = new FormData();
		for (const [k, v] of Object.entries(fields)) if (v) body.append(k, v);
		body.append('file', file);
		return request<ImportResult>(url, { method: 'POST', body, timeoutMs: TIMEOUT });
	};
	return {
		/** The columns with example rows; for an opname, its items still to count. */
		template: (kind: ImportKind, id?: string) => request<ImportTemplate>(path(kind, id)),
		/** What importing would do, line by line; nothing is saved. */
		preview: (kind: ImportKind, file: File, fields: ImportFields = {}, id?: string) =>
			send(`${path(kind, id)}/preview`, file, fields),
		run: (kind: ImportKind, file: File, fields: ImportFields = {}, id?: string) =>
			send(path(kind, id), file, fields)
	};
}
