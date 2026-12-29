import type { Component } from 'svelte';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import FolderTreeIcon from '@lucide/svelte/icons/folder-tree';
import PackageIcon from '@lucide/svelte/icons/package';
import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
import UsersIcon from '@lucide/svelte/icons/users';
import GalleryHorizontalIcon from '@lucide/svelte/icons/gallery-horizontal';
import TruckIcon from '@lucide/svelte/icons/truck';
import ZapIcon from '@lucide/svelte/icons/zap';
import WarehouseIcon from '@lucide/svelte/icons/warehouse';
import RulerIcon from '@lucide/svelte/icons/ruler';
import BoxesIcon from '@lucide/svelte/icons/boxes';
import ClipboardPenIcon from '@lucide/svelte/icons/clipboard-pen';
import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
import type { Messages } from './i18n/index';

type NavKey = keyof Messages['nav'];

export interface NavItem {
	href: string;
	/** Key into the nav messages. */
	label: NavKey;
	icon: Component;
	/** Not built yet: shown so the menu structure is visible, but not clickable. */
	soon?: boolean;
}

export const navGroups: { label: NavKey; items: NavItem[] }[] = [
	{ label: 'overview', items: [{ href: '/', label: 'dashboard', icon: LayoutDashboardIcon }] },
	{
		label: 'masterData',
		items: [
			{ href: '/categories', label: 'categories', icon: FolderTreeIcon },
			{ href: '/products', label: 'products', icon: PackageIcon },
			{ href: '/warehouses', label: 'warehouses', icon: WarehouseIcon },
			{ href: '/units', label: 'units', icon: RulerIcon }
		]
	},
	{
		label: 'inventory',
		items: [
			{ href: '/stocks', label: 'stock', icon: BoxesIcon },
			{ href: '/stock-adjustments', label: 'stockAdjustments', icon: ClipboardPenIcon },
			{ href: '/stock-opnames', label: 'stockOpnames', icon: ClipboardCheckIcon },
			{ href: '/stock-transfers', label: 'stockTransfers', icon: ArrowLeftRightIcon }
		]
	},
	{
		label: 'storefront',
		items: [
			{ href: '/banners', label: 'banners', icon: GalleryHorizontalIcon },
			{ href: '/flash-sales', label: 'flashSales', icon: ZapIcon }
		]
	},
	{
		label: 'sales',
		items: [
			{ href: '/orders', label: 'orders', icon: ShoppingBagIcon },
			{ href: '/customers', label: 'customers', icon: UsersIcon, soon: true }
		]
	},
	{
		label: 'settings',
		items: [{ href: '/settings/shipping', label: 'shipping', icon: TruckIcon }]
	}
];

export function isActive(pathname: string, href: string): boolean {
	return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}
