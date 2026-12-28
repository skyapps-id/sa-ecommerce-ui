import { describe, expect, it } from 'vitest';
import { bannerHref, isExternal } from './banner';

describe('bannerHref', () => {
	it('localizes store paths', () => {
		expect(bannerHref('/categories/sepatu', 'id')).toBe('/categories/sepatu');
		expect(bannerHref('/categories/sepatu', 'en')).toBe('/en/categories/sepatu');
		expect(bannerHref('/search?q=kaos', 'en')).toBe('/en/search?q=kaos');
	});
	it('keeps paths that name a language, and full URLs', () => {
		expect(bannerHref('/en/products/tee', 'id')).toBe('/en/products/tee');
		expect(bannerHref('/en', 'en')).toBe('/en');
		expect(bannerHref('https://example.com/a', 'en')).toBe('https://example.com/a');
	});
	it('drops nothing and anything unsafe', () => {
		expect(bannerHref(null, 'id')).toBeNull();
		expect(bannerHref('//evil.example', 'id')).toBeNull();
		expect(bannerHref('javascript:alert(1)', 'id')).toBeNull();
	});
	it('tells external links apart', () => {
		expect(isExternal('https://example.com')).toBe(true);
		expect(isExternal('/categories/x')).toBe(false);
	});
});
