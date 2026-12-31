import { session } from '@sa-ecommerce/ui/session.svelte.js';
import { companyWide } from '@sa-ecommerce/ui/access.js';
import { mayOpen } from './access';

export { may, session } from '@sa-ecommerce/ui/session.svelte.js';

/** Whether what every branch shares is theirs to change. */
export const forCompany = (): boolean => companyWide(session.admin);

/** Whether a link leads somewhere the user may go. */
export const canOpen = (href: string): boolean => mayOpen(session.admin, href);
