import type { Component } from 'svelte';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
import DatabaseIcon from '@lucide/svelte/icons/database';
import BoxesIcon from '@lucide/svelte/icons/boxes';
import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
import WalletIcon from '@lucide/svelte/icons/wallet';
import GalleryHorizontalIcon from '@lucide/svelte/icons/gallery-horizontal';
import ChartIcon from '@lucide/svelte/icons/chart-column';
import SettingsIcon from '@lucide/svelte/icons/settings';
import type { Messages } from './i18n/index';

type NavKey = keyof Messages['nav'];

export interface NavItem {
	href: string;
	/** Key into the nav messages. */
	label: NavKey;
	/** Not built yet: shown so the menu structure is visible, but not clickable. */
	soon?: boolean;
}

export interface NavLink {
	href: string;
	label: NavKey;
	icon: Component;
}

export interface NavGroup {
	label: NavKey;
	icon: Component;
	items: NavItem[];
}

/** Always visible, above the groups. */
export const homeLink: NavLink = { href: '/', label: 'dashboard', icon: LayoutDashboardIcon };

/** Always visible, above the settings. One page; it links to each report. */
export const reportsLink: NavLink = { href: '/reports', label: 'reports', icon: ChartIcon };

/** Always visible, at the foot of the sidebar. One page; its sections are tabs. */
export const settingsLink: NavLink = { href: '/settings', label: 'settings', icon: SettingsIcon };

/** Groups open and close; the daily work comes first. */
export const navGroups: NavGroup[] = [
	{
		label: 'sales',
		icon: ShoppingBagIcon,
		items: [
			{ href: '/orders', label: 'orders' },
			{ href: '/customers', label: 'customers', soon: true }
		]
	},
	{
		label: 'masterData',
		icon: DatabaseIcon,
		items: [
			{ href: '/categories', label: 'categories' },
			{ href: '/products', label: 'products' },
			{ href: '/warehouses', label: 'warehouses' },
			{ href: '/units', label: 'units' },
			{ href: '/suppliers', label: 'suppliers' },
			{ href: '/expense-categories', label: 'expenseCategories' }
		]
	},
	{
		label: 'inventory',
		icon: BoxesIcon,
		items: [
			{ href: '/stocks', label: 'stock' },
			{ href: '/stock-adjustments', label: 'stockAdjustments' },
			{ href: '/stock-opnames', label: 'stockOpnames' },
			{ href: '/stock-transfers', label: 'stockTransfers' }
		]
	},
	{
		label: 'purchasing',
		icon: ShoppingCartIcon,
		items: [
			{ href: '/purchases', label: 'purchases' },
			{ href: '/purchase-returns', label: 'purchaseReturns' },
			{ href: '/payables', label: 'payables' },
			{ href: '/supplier-payments', label: 'supplierPayments' }
		]
	},
	{
		label: 'finance',
		icon: WalletIcon,
		items: [
			{ href: '/cash-accounts', label: 'cashAccounts' },
			{ href: '/cash-transactions', label: 'cashTransactions' },
			{ href: '/payouts', label: 'payouts' },
			{ href: '/bank-reconciliations', label: 'reconciliations' }
		]
	},
	{
		label: 'storefront',
		icon: GalleryHorizontalIcon,
		items: [
			{ href: '/banners', label: 'banners' },
			{ href: '/flash-sales', label: 'flashSales' }
		]
	}
];

export function isActive(pathname: string, href: string): boolean {
	return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}

/** The group that holds the current page, if any. */
export function activeGroup(pathname: string): NavKey | undefined {
	return navGroups.find((g) => g.items.some((i) => isActive(pathname, i.href)))?.label;
}

/** The groups left open last time; all of them when nothing valid is stored. */
export function parseOpenGroups(stored: string | null): NavKey[] {
	try {
		const list: unknown = JSON.parse(stored ?? '');
		if (Array.isArray(list)) {
			return navGroups.map((g) => g.label).filter((label) => list.includes(label));
		}
	} catch {
		// Nothing stored yet, or not ours.
	}
	return navGroups.map((g) => g.label);
}
