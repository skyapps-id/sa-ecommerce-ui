import { session } from '@sa-ecommerce/ui/session.svelte.js';
import { mayOpen } from './access';

export { may, session } from '@sa-ecommerce/ui/session.svelte.js';

/** Whether a link leads somewhere the user may go. */
export const canOpen = (href: string): boolean => mayOpen(session.admin, href);
