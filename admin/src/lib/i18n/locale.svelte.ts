import { locale } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
import { messages } from './index';

export { locale };

/** Text in the current language; reactive inside components. */
export function t() {
	return messages(locale.current);
}
