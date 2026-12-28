import { describe, expect, it } from 'vitest';
import { pageHref, parseListParams } from './listing';

describe('parseListParams', () => {
	it('falls back on bad input', () => {
		expect(parseListParams(new URL('http://x/k?page=abc&sort=evil'))).toEqual({
			page: 1,
			sort: 'newest'
		});
		expect(parseListParams(new URL('http://x/k?page=3&sort=price_asc'))).toEqual({
			page: 3,
			sort: 'price_asc'
		});
	});
});

describe('pageHref', () => {
	it('keeps other parameters and drops page 1', () => {
		const url = new URL('http://x/cari?q=kaos&page=2');
		expect(pageHref(url, 3)).toBe('/cari?q=kaos&page=3');
		expect(pageHref(url, 1)).toBe('/cari?q=kaos');
		expect(pageHref(new URL('http://x/kategori/a?page=2'), 1)).toBe('/kategori/a');
	});
});
