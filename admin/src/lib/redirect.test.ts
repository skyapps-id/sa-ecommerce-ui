import { describe, expect, it } from 'vitest';
import { loginHref, safeRedirect } from './redirect';

describe('loginHref', () => {
	it('returns to the page the admin was on', () => {
		expect(loginHref(new URL('http://a/products/1?tab=x'))).toBe(
			'/login?redirect=%2Fproducts%2F1%3Ftab%3Dx'
		);
		expect(loginHref(new URL('http://a/'))).toBe('/login');
		expect(loginHref(new URL('http://a/login?redirect=%2Fx'))).toBe('/login');
	});
});

describe('safeRedirect', () => {
	it('keeps paths inside the admin only', () => {
		expect(safeRedirect('/products?page=2')).toBe('/products?page=2');
		expect(safeRedirect(null)).toBe('/');
		expect(safeRedirect('https://evil.example')).toBe('/');
		expect(safeRedirect('//evil.example')).toBe('/');
		expect(safeRedirect('/\\evil.example')).toBe('/');
		expect(safeRedirect('/login')).toBe('/');
	});
});
