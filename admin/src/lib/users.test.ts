import { describe, expect, it } from 'vitest';
import type { Admin, Permission } from '@sa-ecommerce/api';
import { id } from './i18n/id';
import { en } from './i18n/en';
import {
	covers,
	initials,
	permissionGroups,
	randomPassword,
	roleName,
	togglePermission
} from './users';

const catalog: Permission[] = [
	{ code: 'order.view', group: 'sales', needs: [] },
	{ code: 'order.process', group: 'sales', needs: ['order.view'] },
	{ code: 'order.cancel', group: 'sales', needs: ['order.view'] },
	{ code: 'stock.view', group: 'inventory', needs: [] }
];
const admin = (code: '' | 'owner', ...permissions: string[]): Admin => ({
	id: '1',
	name: 'A',
	email: 'a@b.test',
	last_login_at: null,
	role: { id: 'r', code, name: 'X' },
	permissions
});

describe('togglePermission', () => {
	it.each([
		[[], 'order.process', true, ['order.view', 'order.process']],
		[['order.view', 'order.process', 'stock.view'], 'order.view', false, ['stock.view']],
		[['order.view', 'order.process'], 'order.process', false, ['order.view']]
	])('%j with %s set to %s', (chosen, code, on, want) => {
		expect(togglePermission(chosen, code, on, catalog)).toEqual(want);
	});
});

describe('covers', () => {
	it.each([
		['an owner any role', admin('owner'), { code: 'owner', permissions: ['x'] }, true],
		['nobody else the owner role', admin('', 'x'), { code: 'owner', permissions: ['x'] }, false],
		['a role within their own', admin('', 'x', 'y'), { code: '', permissions: ['x'] }, true],
		['not a role beyond it', admin('', 'x'), { code: '', permissions: ['x', 'y'] }, false],
		['nothing when signed out', null, { code: '', permissions: ['x'] }, false]
	] as const)('gives %s', (_, who, role, want) => {
		expect(covers(who, { code: role.code, permissions: [...role.permissions] })).toBe(want);
	});
});

it('groups the catalog in order', () => {
	expect(permissionGroups(catalog).map((g) => [g.key, g.items.length])).toEqual([
		['sales', 3],
		['inventory', 1]
	]);
});

it('names a built-in role in the language, another as written', () => {
	expect(roleName({ code: 'finance', name: 'Staf Keuangan' }, en.roles)).toBe('Finance Staff');
	expect(roleName({ code: '', name: 'Kasir' }, en.roles)).toBe('Kasir');
	expect(roleName(null, id.roles)).toBe('');
});

it.each([
	['Siti Rahma Dewi', 'SR'],
	['admin', 'A'],
	['  ', '']
])('initials of "%s"', (name, want) => expect(initials(name)).toBe(want));

it('makes passwords that differ and have no look-alikes', () => {
	const a = randomPassword();
	expect(a).toMatch(/^[a-km-np-zA-HJ-KM-NP-Z2-9]{12}$/);
	expect(randomPassword()).not.toBe(a);
});

it('has the same labels in both languages', () => {
	for (const part of ['permissions', 'groups', 'names', 'about'] as const) {
		expect(Object.keys(en.roles[part])).toEqual(Object.keys(id.roles[part]));
	}
	for (const part of ['entities', 'verbs', 'values'] as const) {
		expect(Object.keys(en.audit[part])).toEqual(Object.keys(id.audit[part]));
	}
});
