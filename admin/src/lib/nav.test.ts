import { describe, expect, it } from 'vitest';
import { activeGroup, isActive, navGroups, parseOpenGroups } from './nav';

describe('isActive', () => {
	it.each([
		['/', '/', true],
		['/categories', '/', false],
		['/categories', '/categories', true],
		['/categories/abc', '/categories', true],
		['/categories-old', '/categories', false]
	])('%s under %s is %s', (path, href, want) => {
		expect(isActive(path, href)).toBe(want);
	});
});

describe('activeGroup', () => {
	it.each([
		['/purchases/new', 'purchasing'],
		['/orders', 'sales'],
		['/marketplace/orders/abc', 'sales'],
		['/marketplace/wallet', 'finance'],
		['/customers/abc', 'masterData'],
		['/stock-movements', 'inventory'],
		['/roles/abc', 'userManagement'],
		['/', undefined],
		['/settings/seo', undefined]
	])('%s is in %s', (path, want) => {
		expect(activeGroup(path)).toBe(want);
	});
});

describe('parseOpenGroups', () => {
	const all = navGroups.map((g) => g.label);

	it.each([
		[null, all],
		['not json', all],
		['{}', all],
		['[]', []],
		['["finance","gone","sales"]', ['sales', 'finance']]
	])('%s gives %j', (stored, want) => {
		expect(parseOpenGroups(stored)).toEqual(want);
	});
});
