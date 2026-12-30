import type { Request } from './client';
import type { Locale } from './locale';
import type {
	Address,
	AddressInput,
	Admin,
	ChangePasswordInput,
	Customer,
	CustomerSession,
	LoginInput,
	LoyaltyStatus,
	ProfileInput,
	PublicPromotion,
	RegisterInput
} from './types';

type Message = { message: string };
const enc = encodeURIComponent;

/**
 * Customer sign-in, called by the front server only: it keeps the token in its
 * own httpOnly cookie and passes it back as getToken (server RFC 0006 S4).
 */
export function authApi(request: Request) {
	return {
		register: (input: RegisterInput) =>
			request<CustomerSession>('/v1/auth/register', { method: 'POST', body: input }),
		login: (input: LoginInput) =>
			request<CustomerSession>('/v1/auth/login', { method: 'POST', body: input }),
		logout: () => request<Message>('/v1/auth/logout', { method: 'POST' })
	};
}

/** The signed-in customer; needs getToken. */
export function accountApi(request: Request) {
	return {
		get: () => request<Customer>('/v1/account'),
		vouchers: {
			/** Vouchers the customer can use. */
			list: (locale?: Locale) =>
				request<{ list: PublicPromotion[] }>('/v1/account/vouchers', { query: { locale } }),
			save: (code: string) =>
				request<Message>('/v1/account/vouchers', { method: 'POST', body: { code } })
		},
		/** Points and tier of the current year. */
		loyalty: () => request<LoyaltyStatus>('/v1/account/loyalty'),
		update: (input: ProfileInput) =>
			request<Customer>('/v1/account', { method: 'PUT', body: input }),
		/** Signs out every other device of the account. */
		changePassword: (input: ChangePasswordInput) =>
			request<Message>('/v1/account/password', { method: 'PUT', body: input }),
		addresses: {
			list: () => request<{ list: Address[] }>('/v1/account/addresses'),
			create: (input: AddressInput) =>
				request<Address>('/v1/account/addresses', { method: 'POST', body: input }),
			update: (id: string, input: AddressInput) =>
				request<Address>(`/v1/account/addresses/${enc(id)}`, { method: 'PUT', body: input }),
			remove: (id: string) =>
				request<Message>(`/v1/account/addresses/${enc(id)}`, { method: 'DELETE' })
		}
	};
}

/** Admin session lives in an httpOnly cookie: create the client with credentials 'include'. */
export function adminAuthApi(request: Request) {
	return {
		login: (input: LoginInput) =>
			request<Admin>('/v1/admin/auth/login', { method: 'POST', body: input }),
		logout: () => request<Message>('/v1/admin/auth/logout', { method: 'POST' }),
		me: () => request<Admin>('/v1/admin/auth/me')
	};
}
