import { page } from '$app/state';
import { localeFromPath, localizePath, messages, type Alternates, alternatesOf } from './index';

// Helpers for components: the language comes from the URL, so error pages of
// unknown /en/... paths are English too.

export function currentLocale() {
	return localeFromPath(page.url.pathname);
}

/** Text in the current language. */
export function t() {
	return messages(currentLocale());
}

/** A site path in the current language. */
export function href(path: string): string {
	return localizePath(path, currentLocale());
}

/** The current page in every language: from page data when slugs differ. */
export function currentAlternates(): Alternates {
	return (page.data as { alternates?: Alternates }).alternates ?? alternatesOf(page.url.pathname);
}
