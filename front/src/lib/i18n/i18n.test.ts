import { describe, expect, it } from 'vitest';
import {
	alternatesFromSlugs,
	alternatesOf,
	delocalizePath,
	localeFromPath,
	localizePath,
	messages
} from './index';
import { en } from './en';
import { id } from './id';

describe('paths', () => {
	it.each([
		['/', 'id', '/'],
		['/products/kaos', 'id', '/products/kaos'],
		['/en', 'en', '/'],
		['/en/products/tee', 'en', '/products/tee'],
		['/english', 'id', '/english']
	])('%s is %s at %s', (pathname, locale, path) => {
		expect(localeFromPath(pathname)).toBe(locale);
		expect(delocalizePath(pathname)).toBe(path);
	});

	it('adds the prefix for English only', () => {
		expect(localizePath('/', 'id')).toBe('/');
		expect(localizePath('/', 'en')).toBe('/en');
		expect(localizePath('/search', 'en')).toBe('/en/search');
	});

	it('builds alternates', () => {
		expect(alternatesOf('/en/search')).toEqual({ id: '/search', en: '/en/search' });
		expect(alternatesFromSlugs('/products/', { id: 'kaos-polos', en: 'plain-tee' })).toEqual({
			id: '/products/kaos-polos',
			en: '/en/products/plain-tee'
		});
	});
});

describe('messages', () => {
	it('has every key in both languages', () => {
		const keys = (o: object): string[] =>
			Object.entries(o).flatMap(([k, v]) =>
				typeof v === 'object' ? keys(v).map((s) => `${k}.${s}`) : [k]
			);
		expect(keys(en)).toEqual(keys(id));
	});

	it('formats with values', () => {
		expect(messages('en').product.save(25)).toBe('Save 25%');
		expect(messages('id').category.title('Kaos', 2)).toBe('Kaos - Halaman 2');
	});
});
