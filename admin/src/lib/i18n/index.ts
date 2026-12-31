import type { Locale } from '@sa-ecommerce/api';
import { en } from './en';
import { id, type Messages } from './id';

export type { Messages };

const DICTIONARIES: Record<Locale, Messages> = { id, en };

export function messages(locale: Locale): Messages {
	return DICTIONARIES[locale];
}
