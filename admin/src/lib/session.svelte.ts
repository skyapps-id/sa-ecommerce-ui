import type { Admin } from '@sa-ecommerce/api';
import { holds, mayOpen } from './access';

/**
 * The signed-in admin. The session itself is an httpOnly cookie the browser
 * sends to the API; this only mirrors who it belongs to (server RFC 0006 S3).
 */
class SessionState {
	admin = $state<Admin | null>(null);
}

export const session = new SessionState();

/** Whether to show an action: true when the user has any of the permissions. */
export const may = (...permissions: string[]): boolean => holds(session.admin, ...permissions);

/** Whether a link leads somewhere the user may go. */
export const canOpen = (href: string): boolean => mayOpen(session.admin, href);
