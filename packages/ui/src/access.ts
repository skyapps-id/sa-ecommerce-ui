import type { Admin } from '@sa-ecommerce/api';

export type Holder =
	(Pick<Admin, 'permissions'> & Partial<Pick<Admin, 'role' | 'all_branches'>>) | null;

/**
 * What every branch shares: the catalog, promotions, the books, the users.
 * Someone who does not reach all branches cannot use these, whatever their
 * role says (server RFC 0027 §6).
 */
const SHARED = new Set([
	'product.manage',
	'banner.manage',
	'promotion.view',
	'promotion.manage',
	'review.manage',
	'user.manage',
	'role.manage',
	'audit.view',
	'ledger.view',
	'ledger.manage',
	'ledger.close',
	'settings.manage',
	'integration.manage',
	'branch.manage'
]);

/** Whether the user reaches every branch, and what belongs to the company. */
export const companyWide = (admin: Holder): boolean => admin?.all_branches !== false;

/** True when the user has any of the permissions; the API lists all of them for an owner. */
export function holds(admin: Holder, ...permissions: string[]): boolean {
	return permissions.some(
		(p) => admin?.permissions.includes(p) && (companyWide(admin) || !SHARED.has(p))
	);
}
