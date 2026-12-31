import type { Locale } from '@sa-ecommerce/api';

/** Name of each language in itself, for the language switcher. */
export const LANGUAGE_NAME: Record<Locale, string> = { id: 'Bahasa Indonesia', en: 'English' };

/** Intl locale for dates and lists. */
export const INTL_LOCALE: Record<Locale, string> = { id: 'id-ID', en: 'en-GB' };

/**
 * The language to start in: the saved choice, else English for an English
 * browser, else Indonesian.
 */
export function initialLocale(saved: string | null, browser: string | undefined): Locale {
	if (saved === 'id' || saved === 'en') return saved;
	return browser?.toLowerCase().startsWith('en') ? 'en' : 'id';
}
