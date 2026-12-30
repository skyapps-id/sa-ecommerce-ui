import { describe, expect, it } from 'vitest';
import type { PaymentRoutes, Provider } from '@sa-ecommerce/api';
import {
	choices,
	emptyKinds,
	paymentForm,
	paymentInput,
	providerInput,
	rebound
} from './integrations';

const doku = {
	id: 'doku',
	kind: 'payment',
	configured: true,
	groups: ['qris', 'va'],
	values: { mode: 'sandbox', client_id: 'A' },
	fields: [
		{ key: 'mode', rebinds: true },
		{ key: 'client_id', rebinds: true },
		{ key: 'secret_key', secret: true, rebinds: false }
	]
} as unknown as Provider;

const routes: PaymentRoutes = {
	hosted: '',
	routes: { qris: 'doku' },
	methods: ['doku:QRIS'],
	available: [
		{ provider: 'doku', kind: 'qris', code: 'QRIS', name: 'QRIS' },
		{ provider: 'doku', kind: 'va', code: 'BCA', name: 'BCA' }
	]
};

describe('integrations', () => {
	it('offers only connected providers that have the group', () => {
		const off = { ...doku, id: 'other', configured: false };
		expect(choices([doku, off], 'payment', 'va').map((p) => p.id)).toEqual(['doku']);
		expect(choices([doku], 'payment', 'card')).toEqual([]);
		expect(choices([doku], 'shipping', 'va')).toEqual([]);
	});

	it('asks for the secrets again when the account changes', () => {
		expect(rebound(doku, { mode: 'sandbox', client_id: 'A' })).toBe(false);
		expect(rebound(doku, { mode: 'production', client_id: 'A' })).toBe(true);
	});

	it('sends only the secrets that were typed', () => {
		expect(providerInput({ mode: 'x' }, { api_key: 'k', pin: ' ' })).toEqual({
			values: { mode: 'x' },
			secrets: { api_key: 'k' }
		});
	});

	it('leaves out kinds that are off, and names those without a method', () => {
		const f = paymentForm(routes);
		expect(f.routes.va).toBe('');
		expect(paymentInput(f)).toEqual({
			hosted: '',
			routes: { qris: 'doku' },
			methods: ['doku:QRIS']
		});
		expect(emptyKinds(f, routes.available)).toEqual([]);
		f.routes.va = 'doku';
		expect(emptyKinds(f, routes.available)).toEqual(['va']);
	});
});
