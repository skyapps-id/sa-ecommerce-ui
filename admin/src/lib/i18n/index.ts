import type { Locale } from '@sa-ecommerce/api';
import { en } from './en';
import { id, type Messages } from './id';

export type { Messages };

const DICTIONARIES: Record<Locale, Messages> = { id, en };

export function messages(locale: Locale): Messages {
	return DICTIONARIES[locale];
}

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
