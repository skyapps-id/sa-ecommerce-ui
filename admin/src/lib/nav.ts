import type { Component } from 'svelte';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import FolderTreeIcon from '@lucide/svelte/icons/folder-tree';
import PackageIcon from '@lucide/svelte/icons/package';
import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
import UsersIcon from '@lucide/svelte/icons/users';

export interface NavItem {
	href: string;
	label: string;
	icon: Component;
	/** Not built yet: shown so the menu structure is visible, but not clickable. */
	soon?: boolean;
}

export const navGroups: { label: string; items: NavItem[] }[] = [
	{ label: 'Ringkasan', items: [{ href: '/', label: 'Dashboard', icon: LayoutDashboardIcon }] },
	{
		label: 'Katalog',
		items: [
			{ href: '/categories', label: 'Kategori', icon: FolderTreeIcon },
			{ href: '/products', label: 'Produk', icon: PackageIcon, soon: true }
		]
	},
	{
		label: 'Penjualan',
		items: [
			{ href: '/orders', label: 'Pesanan', icon: ShoppingBagIcon, soon: true },
			{ href: '/customers', label: 'Pelanggan', icon: UsersIcon, soon: true }
		]
	}
];

export function isActive(pathname: string, href: string): boolean {
	return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}
