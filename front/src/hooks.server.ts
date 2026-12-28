import type { Handle } from '@sveltejs/kit/hooks';
import { localeFromPath } from '#lib/i18n/index.js';

/** <html lang> follows the URL's language (server RFC 0005). */
export const handle: Handle = ({ event, resolve }) => {
	const lang = localeFromPath(event.url.pathname);
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
