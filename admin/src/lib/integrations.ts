import type { PaymentRoutes, PaymentRoutesInput, Provider, ProviderInput } from '@sa-ecommerce/api';
import { api } from '@sa-ecommerce/ui/api.js';
import type { Messages } from './i18n/index';

export type ProviderKind = Provider['kind'];

/** In the order the server and the store show them. */
export const PAYMENT_KINDS = ['qris', 'va', 'ewallet', 'card', 'store'];
export const SERVICE_GROUPS = ['instant', 'same_day', 'next_day', 'regular', 'cargo'];

/** "biteship:jne", as the server names a courier or method of a provider. */
export const qualified = (provider: string, code: string) => `${provider}:${code}`;

/** Connected providers of a kind that can take a group. */
export function choices(list: Provider[], kind: ProviderKind, group: string): Provider[] {
	return list.filter((p) => p.kind === kind && p.configured && p.groups.includes(group));
}

/** True when a changed field means another account, so its secrets must be given again. */
export function rebound(p: Provider, values: Record<string, string>): boolean {
	return p.fields.some((f) => f.rebinds && p.values[f.key] && values[f.key] !== p.values[f.key]);
}

/** What to send: every plain field, and only the secrets that were typed. */
export function providerInput(
	values: Record<string, string>,
	secrets: Record<string, string>
): ProviderInput {
	const typed = Object.entries(secrets).filter(([, v]) => v.trim() !== '');
	return { values: { ...values }, secrets: Object.fromEntries(typed) };
}

/** Where a kind of provider is set up: storage is the Owner's alone (server RFC 0026). */
export const providerSource = (kind: ProviderKind) =>
	kind === 'storage'
		? { api: api.admin.storage, key: ['storage'] }
		: { api: api.admin.integrations, key: ['settings'] };

/** Why a storage account was refused: a code, then what it is about. */
export function storageRefusal(reason: string, m: Messages['storage']): string {
	const [code, about = ''] = reason.split(' ');
	return m.refused[code]?.(about) ?? m.refusedOther(reason);
}

export function fieldText(reason: string | undefined, m: Messages['integrations']['errors']) {
	if (!reason) return undefined;
	if (m.reasons[reason]) return m.reasons[reason];
	if (reason === 'required') return m.required;
	if (reason.startsWith('no spaces')) return m.chars;
	if (reason.startsWith('at most')) return m.tooLong;
	return reason;
}

/** The routes as edited: a kind that is off has an empty provider. */
export interface PaymentForm {
	hosted: string;
	routes: Record<string, string>;
	methods: string[];
}

export function paymentForm(r: PaymentRoutes): PaymentForm {
	return {
		hosted: r.hosted,
		routes: Object.fromEntries(PAYMENT_KINDS.map((k) => [k, r.routes[k] ?? ''])),
		methods: [...r.methods]
	};
}

/** Leaves out what is off, so nothing changes when only the order does. */
export function paymentInput(f: PaymentForm): PaymentRoutesInput {
	return {
		hosted: f.hosted,
		routes: Object.fromEntries(Object.entries(f.routes).filter(([, id]) => id)),
		methods: [...f.methods].sort()
	};
}

/** Kinds that are on without a single method ticked. */
export function emptyKinds(f: PaymentForm, available: PaymentRoutes['available']): string[] {
	return PAYMENT_KINDS.filter(
		(k) =>
			f.routes[k] &&
			!available.some(
				(a) =>
					a.kind === k &&
					a.provider === f.routes[k] &&
					f.methods.includes(qualified(a.provider, a.code))
			)
	);
}
