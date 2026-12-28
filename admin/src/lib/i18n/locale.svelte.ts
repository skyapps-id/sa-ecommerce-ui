import type { Locale } from '@sa-ecommerce/api';
import { initialLocale, messages } from './index';

const KEY = 'admin-locale';

// The admin is an SPA (ssr = false), so the browser is always there; the
// guards keep tests and tooling that import this module working.
function load(): Locale {
	if (typeof window === 'undefined') return 'id';
	return initialLocale(localStorage.getItem(KEY), navigator.language);
}

class LocaleState {
	current = $state<Locale>(load());

	set(locale: Locale) {
		this.current = locale;
		localStorage.setItem(KEY, locale);
		document.documentElement.lang = locale;
	}
}

/** The admin's language, kept in the browser (server RFC 0005 L3). */
export const locale = new LocaleState();

/** Text in the current language; reactive inside components. */
export function t() {
	return messages(locale.current);
}
