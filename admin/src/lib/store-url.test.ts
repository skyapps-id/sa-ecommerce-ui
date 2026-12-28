import { describe, expect, it } from 'vitest';
import { storeProductPath } from './store-url';

describe('storeProductPath', () => {
	const product = { slug: 'kaos-polos', translations: { en: { slug: 'plain-tee' } } } as never;

	it('uses the slug of the language', () => {
		expect(storeProductPath(product, 'id')).toBe('/products/kaos-polos');
		expect(storeProductPath(product, 'en')).toBe('/en/products/plain-tee');
	});

	it('falls back to the Indonesian slug', () => {
		expect(storeProductPath({ slug: 'kaos', translations: {} } as never, 'en')).toBe(
			'/en/products/kaos'
		);
	});
});
