import type { Admin } from '@sa-ecommerce/api';

export type Holder = (Pick<Admin, 'permissions'> & Partial<Pick<Admin, 'role'>>) | null;

/** True when the user has any of the permissions; the API lists all of them for an owner. */
export function holds(admin: Holder, ...permissions: string[]): boolean {
	return permissions.some((p) => admin?.permissions.includes(p));
}
