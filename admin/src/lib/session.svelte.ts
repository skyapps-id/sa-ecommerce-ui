import type { Admin } from '@sa-ecommerce/api';

/**
 * The signed-in admin. The session itself is an httpOnly cookie the browser
 * sends to the API; this only mirrors who it belongs to (server RFC 0006 S3).
 */
class SessionState {
	admin = $state<Admin | null>(null);
}

export const session = new SessionState();
