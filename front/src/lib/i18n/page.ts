import { page } from '$app/state';
import type { PublicStore } from '@sa-ecommerce/api';
import { fallbackStore } from '#lib/config.js';
import { localeFromPath, localizePath, messages, type Alternates, alternatesOf } from './index';

// Helpers for components: the language comes from the URL, so error pages of
// unknown /en/... paths are English too.

export function currentLocale() {
	return localeFromPath(page.url.pathname);
}

/** The store's name, logo, contact and SEO defaults, from the root layout. */
export function store(): PublicStore {
	return (page.data as { store?: PublicStore }).store ?? fallbackStore(currentLocale());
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
