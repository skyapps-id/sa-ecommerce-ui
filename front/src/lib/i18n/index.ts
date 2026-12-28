import { DEFAULT_LOCALE, LOCALES, type Locale } from '@sa-ecommerce/api';
import { en } from './en';
import { id, type Messages } from './id';

export type { Messages };

const DICTIONARIES: Record<Locale, Messages> = { id, en };

export function messages(locale: Locale): Messages {
	return DICTIONARIES[locale];
}

/** Open Graph locale names. */
export const OG_LOCALE: Record<Locale, string> = { id: 'id_ID', en: 'en_US' };

/** Name of each language in itself, for the language switcher. */
export const LANGUAGE_NAME: Record<Locale, string> = { id: 'Bahasa Indonesia', en: 'English' };

/**
 * Indonesian lives at the root and every other language under its own prefix
 * (server RFC 0005 L2): /products/x and /en/products/x.
 */
export function localeFromPath(pathname: string): Locale {
	for (const l of LOCALES) {
		if (l !== DEFAULT_LOCALE && (pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return l;
	}
	return DEFAULT_LOCALE;
}

/** The locale of a [[lang=lang]] route param. */
export function localeFromParam(lang: string | undefined): Locale {
	return lang === 'en' ? 'en' : DEFAULT_LOCALE;
}

/** The path without its language prefix: /en/products/x -> /products/x. */
export function delocalizePath(pathname: string): string {
	const l = localeFromPath(pathname);
	if (l === DEFAULT_LOCALE) return pathname;
	return pathname.slice(l.length + 1) || '/';
}

/** A site path in locale: ('/products/x', 'en') -> '/en/products/x'. */
export function localizePath(path: string, locale: Locale): string {
	if (locale === DEFAULT_LOCALE) return path;
	return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** Path of one page in every language. */
export type Alternates = Record<Locale, string>;

/** The current page in every language, when its path is the same in all of them. */
export function alternatesOf(pathname: string): Alternates {
	const path = delocalizePath(pathname);
	return Object.fromEntries(LOCALES.map((l) => [l, localizePath(path, l)])) as Alternates;
}

/** A product or category page in every language, from the API's slugs. */
export function alternatesFromSlugs(base: string, slugs: Record<Locale, string>): Alternates {
	return Object.fromEntries(
		LOCALES.map((l) => [l, localizePath(`${base}${slugs[l]}`, l)])
	) as Alternates;
}
