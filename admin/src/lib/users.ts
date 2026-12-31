import type { Admin, Permission, Role, UserRole } from '@sa-ecommerce/api';
import { holds } from '@sa-ecommerce/ui/access.js';
import type { Messages } from './i18n/index';

type Named = Pick<UserRole, 'code' | 'name'>;

/** A built-in role is named in the user's language, the others as the shop wrote them. */
export function roleName(role: Named | null, m: Messages['roles']): string {
	return role ? (m.names[role.code] ?? role.name) : '';
}

/** Whether the user holds everything the role gives, so they may hand it out or change it. */
export function covers(admin: Admin | null, role: Pick<Role, 'code' | 'permissions'>): boolean {
	if (admin?.role?.code === 'owner') return true;
	return role.code !== 'owner' && role.permissions.every((p) => holds(admin, p));
}

/** Ticks a permission with what it needs, or unticks it with what needs it. */
export function togglePermission(
	chosen: string[],
	code: string,
	on: boolean,
	catalog: Permission[]
): string[] {
	const change = on
		? [code, ...(catalog.find((p) => p.code === code)?.needs ?? [])]
		: [code, ...catalog.filter((p) => p.needs.includes(code)).map((p) => p.code)];
	const next = new Set(chosen);
	for (const c of change) {
		if (on) next.add(c);
		else next.delete(c);
	}
	return catalog.map((p) => p.code).filter((c) => next.has(c));
}

/** The catalog by its groups, in order. */
export function permissionGroups(catalog: Permission[]): { key: string; items: Permission[] }[] {
	const groups: { key: string; items: Permission[] }[] = [];
	for (const p of catalog) {
		const g = groups.find((x) => x.key === p.group);
		if (g) g.items.push(p);
		else groups.push({ key: p.group, items: [p] });
	}
	return groups;
}

/** "Siti Rahma" -> "SR". */
export function initials(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	return words
		.slice(0, 2)
		.map((w) => [...w][0].toUpperCase())
		.join('');
}
