import type { Request } from './client';
import type {
	AuditLog,
	CreateUserInput,
	ListResult,
	Permission,
	Role,
	RoleInput,
	User,
	UserInput
} from './types';

type Message = { message: string };
const enc = encodeURIComponent;

/** People who may use the dashboard (server RFC 0021). They are never deleted. */
export function adminUsersApi(request: Request) {
	return {
		/** By name; q matches name or email; role takes role ids. */
		list: (
			q: { q?: string; role?: string[]; active?: boolean; page?: number; limit?: number } = {}
		) => request<ListResult<User>>('/v1/admin/users', { query: { ...q, q: q.q || undefined } }),
		create: (input: CreateUserInput) =>
			request<User>('/v1/admin/users', { method: 'POST', body: input }),
		update: (id: string, input: UserInput) =>
			request<User>(`/v1/admin/users/${enc(id)}`, { method: 'PUT', body: input }),
		/** Signs them out everywhere. */
		setPassword: (id: string, password: string) =>
			request<Message>(`/v1/admin/users/${enc(id)}/password`, {
				method: 'PUT',
				body: { password }
			})
	};
}

export function adminRolesApi(request: Request) {
	return {
		list: () => request<Role[]>('/v1/admin/roles'),
		get: (id: string) => request<Role>(`/v1/admin/roles/${enc(id)}`),
		create: (input: RoleInput) => request<Role>('/v1/admin/roles', { method: 'POST', body: input }),
		update: (id: string, input: RoleInput) =>
			request<Role>(`/v1/admin/roles/${enc(id)}`, { method: 'PUT', body: input }),
		remove: (id: string) => request<Message>(`/v1/admin/roles/${enc(id)}`, { method: 'DELETE' }),
		/** Every permission there is, in the order to show them. */
		permissions: () => request<Permission[]>('/v1/admin/permissions')
	};
}

export function adminAuditApi(request: Request) {
	return {
		/** Newest first; from and to are days in WIB. */
		list: (
			q: {
				q?: string;
				user?: string[];
				entity?: string[];
				from?: string;
				to?: string;
				page?: number;
				limit?: number;
			} = {}
		) =>
			request<ListResult<AuditLog>>('/v1/admin/audit-logs', {
				query: { ...q, q: q.q || undefined, from: q.from || undefined, to: q.to || undefined }
			})
	};
}
