import { DEFAULT_LOCALE, type Locale } from '@sa-ecommerce/api';
import { localeFromPath, localizePath } from './i18n/index';

/**
 * Where a banner leads, in locale. Admins write store paths in Indonesian
 * ("/categories/sepatu"); a path that already names a language and full
 * http(s) URLs are kept as they are. Anything else is dropped.
 */
export function bannerHref(link: string | null, locale: Locale): string | null {
	if (!link) return null;
	if (/^https?:\/\//i.test(link)) return link;
	if (!link.startsWith('/') || link.startsWith('//')) return null;
	if (localeFromPath(link.split(/[?#]/)[0]) !== DEFAULT_LOCALE) return link;
	return localizePath(link, locale);
}

/** Whether a link leaves the store, to open it with rel="noopener". */
export function isExternal(link: string): boolean {
	return /^https?:\/\//i.test(link);
}
