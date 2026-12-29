import { redirect } from '@sveltejs/kit';

/** The menu opens Settings on its first tab. */
export function load() {
	redirect(307, '/settings/general');
}
