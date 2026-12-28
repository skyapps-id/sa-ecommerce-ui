import type { Locale, Product } from '@sa-ecommerce/api';

/**
 * The product's page in the store, in locale: Indonesian at the root, English
 * under /en with its English slug when it has one (server RFC 0005).
 */
export function storeProductPath(
	p: Pick<Product, 'slug' | 'translations'>,
	locale: Locale
): string {
	if (locale === 'id') return `/products/${p.slug}`;
	return `/${locale}/products/${p.translations[locale]?.slug || p.slug}`;
}
