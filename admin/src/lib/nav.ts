import type { Component } from 'svelte';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import ChartIcon from '@lucide/svelte/icons/chart-column';
import SettingsIcon from '@lucide/svelte/icons/settings';
import ShoppingBasketIcon from '@lucide/svelte/icons/shopping-basket';
import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
import StoreIcon from '@lucide/svelte/icons/store';
import RouteIcon from '@lucide/svelte/icons/route';
import BikeIcon from '@lucide/svelte/icons/bike';
import UndoDotIcon from '@lucide/svelte/icons/undo-dot';
import UsersIcon from '@lucide/svelte/icons/users';
import TagsIcon from '@lucide/svelte/icons/tags';
import PackageIcon from '@lucide/svelte/icons/package';
import Building2Icon from '@lucide/svelte/icons/building-2';
import WarehouseIcon from '@lucide/svelte/icons/warehouse';
import RulerIcon from '@lucide/svelte/icons/ruler';
import TruckIcon from '@lucide/svelte/icons/truck';
import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
import BoxesIcon from '@lucide/svelte/icons/boxes';
import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
import Undo2Icon from '@lucide/svelte/icons/undo-2';
import HourglassIcon from '@lucide/svelte/icons/hourglass';
import HistoryIcon from '@lucide/svelte/icons/history';
import WalletIcon from '@lucide/svelte/icons/wallet';
import WalletCardsIcon from '@lucide/svelte/icons/wallet-cards';
import ArrowDownUpIcon from '@lucide/svelte/icons/arrow-down-up';
import BanknoteIcon from '@lucide/svelte/icons/banknote';
import LandmarkIcon from '@lucide/svelte/icons/landmark';
import GalleryHorizontalIcon from '@lucide/svelte/icons/gallery-horizontal';
import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
import ZapIcon from '@lucide/svelte/icons/zap';
import ListTreeIcon from '@lucide/svelte/icons/list-tree';
import LockIcon from '@lucide/svelte/icons/lock';
import NotebookPenIcon from '@lucide/svelte/icons/notebook-pen';
import BookOpenIcon from '@lucide/svelte/icons/book-open';
import ScaleIcon from '@lucide/svelte/icons/scale';
import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
import FileSpreadsheetIcon from '@lucide/svelte/icons/file-spreadsheet';
import GaugeIcon from '@lucide/svelte/icons/gauge';
import WavesIcon from '@lucide/svelte/icons/waves';
import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
import UserCogIcon from '@lucide/svelte/icons/user-cog';
import type { Messages } from './i18n/index';

type NavKey = keyof Messages['nav'];

export interface NavLink {
	href: string;
	/** Key into the nav messages. */
	label: NavKey;
	icon: Component;
}

export interface NavItem extends NavLink {
	/** Not built yet: shown so the menu structure is visible, but not clickable. */
	soon?: boolean;
}

export interface NavGroup {
	label: NavKey;
	items: NavItem[];
}

/** Always visible, above the groups. */
export const homeLink: NavLink = { href: '/', label: 'dashboard', icon: LayoutDashboardIcon };

/** Below the groups. One page; it links to each report. */
export const reportsLink: NavLink = { href: '/reports', label: 'reports', icon: ChartIcon };

/** At the foot of the sidebar. One page; it links to each setting. */
export const settingsLink: NavLink = { href: '/settings', label: 'settings', icon: SettingsIcon };

/** Groups open and close. Master data, then the daily work from selling to the books, then what is set up now and then. */
export const navGroups: NavGroup[] = [
	{
		label: 'masterData',
		items: [
			{ href: '/categories', label: 'categories', icon: TagsIcon },
			{ href: '/products', label: 'products', icon: PackageIcon },
			{ href: '/branches', label: 'branches', icon: Building2Icon },
			{ href: '/warehouses', label: 'warehouses', icon: WarehouseIcon },
			{ href: '/units', label: 'units', icon: RulerIcon },
			{ href: '/customers', label: 'customers', icon: UsersIcon },
			{ href: '/suppliers', label: 'suppliers', icon: TruckIcon },
			{ href: '/drivers', label: 'drivers', icon: BikeIcon },
			{ href: '/expense-categories', label: 'expenseCategories', icon: ReceiptTextIcon }
		]
	},
	{
		label: 'sales',
		items: [
			{ href: '/orders', label: 'orders', icon: ShoppingBagIcon },
			{ href: '/marketplace/orders', label: 'shopeeOrders', icon: ShoppingBasketIcon },
			{ href: '/store-sales', label: 'storeSales', icon: StoreIcon },
			{ href: '/delivery-trips', label: 'deliveries', icon: RouteIcon },
			{ href: '/refunds', label: 'refunds', icon: UndoDotIcon },
			{ href: '/receivables', label: 'receivables', icon: HourglassIcon }
		]
	},
	{
		label: 'purchasing',
		items: [
			{ href: '/purchases', label: 'purchases', icon: ShoppingCartIcon },
			{ href: '/purchase-returns', label: 'purchaseReturns', icon: Undo2Icon },
			{ href: '/payables', label: 'payables', icon: HourglassIcon }
		]
	},
	{
		label: 'inventory',
		items: [
			{ href: '/stocks', label: 'stock', icon: BoxesIcon },
			{ href: '/stock-movements', label: 'stockMovements', icon: HistoryIcon },
			{ href: '/stock-adjustments', label: 'stockAdjustments', icon: SlidersHorizontalIcon },
			{ href: '/stock-opnames', label: 'stockOpnames', icon: ClipboardCheckIcon },
			{ href: '/stock-transfers', label: 'stockTransfers', icon: ArrowLeftRightIcon }
		]
	},
	{
		label: 'finance',
		items: [
			{ href: '/cash-accounts', label: 'cashAccounts', icon: WalletIcon },
			{ href: '/cash-transactions', label: 'cashTransactions', icon: ArrowDownUpIcon },
			{ href: '/payouts', label: 'payouts', icon: BanknoteIcon },
			{ href: '/marketplace/wallet', label: 'shopeeWallet', icon: WalletCardsIcon },
			{ href: '/bank-reconciliations', label: 'reconciliations', icon: LandmarkIcon }
		]
	},
	{
		label: 'accounting',
		items: [
			{ href: '/accounting', label: 'accountingOverview', icon: GaugeIcon },
			{ href: '/accounts', label: 'chartOfAccounts', icon: ListTreeIcon },
			{ href: '/journals', label: 'journals', icon: NotebookPenIcon },
			{ href: '/general-ledger', label: 'generalLedger', icon: BookOpenIcon },
			{ href: '/trial-balance', label: 'trialBalance', icon: ScaleIcon },
			{ href: '/income-statement', label: 'incomeStatement', icon: TrendingUpIcon },
			{ href: '/balance-sheet', label: 'balanceSheet', icon: FileSpreadsheetIcon },
			{ href: '/cash-flow', label: 'cashFlow', icon: WavesIcon },
			{ href: '/period-closing', label: 'periodClosing', icon: LockIcon }
		]
	},
	{
		label: 'storefront',
		items: [
			{ href: '/banners', label: 'banners', icon: GalleryHorizontalIcon },
			{ href: '/promotions', label: 'promotions', icon: TicketPercentIcon },
			{ href: '/flash-sales', label: 'flashSales', icon: ZapIcon },
			{ href: '/reviews', label: 'reviews', icon: MessageSquareTextIcon }
		]
	},
	{
		label: 'userManagement',
		items: [
			{ href: '/users', label: 'users', icon: UserCogIcon },
			{ href: '/roles', label: 'roles', icon: ShieldCheckIcon },
			{ href: '/audit-logs', label: 'auditLog', icon: ScrollTextIcon }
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
