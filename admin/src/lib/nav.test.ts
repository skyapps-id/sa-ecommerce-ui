import { describe, expect, it } from 'vitest';
import { isActive } from './nav';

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
