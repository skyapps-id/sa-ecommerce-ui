import type { Request } from './client';
import type { Locale } from './locale';
import type { EmailListQuery, EmailLog, ListResult, MailStatus } from './types';

/** How the store emails its customers, and what it sent (server RFC 0020). */
export function adminMailApi(request: Request) {
	return {
		status: () => request<MailStatus>('/v1/admin/settings/email'),
		/** Sends one right now; MAIL_FAILED carries the provider's reason. */
		test: (to: string, locale: Locale) =>
			request<{ message: string }>('/v1/admin/settings/email/test', {
				method: 'POST',
				body: { to },
				query: { locale }
			}),
		/** q is the start of an address or order number. */
		list: (query: EmailListQuery = {}) =>
			request<ListResult<EmailLog>>('/v1/admin/emails', {
				query: { ...query, q: query.q || undefined }
			}),
		retry: (id: string) =>
			request<{ message: string }>(`/v1/admin/emails/${encodeURIComponent(id)}/retry`, {
				method: 'POST'
			})
	};
}
