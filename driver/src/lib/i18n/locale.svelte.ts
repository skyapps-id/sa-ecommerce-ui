import { locale } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
import { en } from './en';
import { id } from './id';

/** The driver app's own text in the current language. */
export const own = () => (locale.current === 'en' ? en : id);
