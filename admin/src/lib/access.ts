import { companyWide, holds, type Holder } from '@sa-ecommerce/ui/access.js';
import type { NavGroup } from './nav';

/** Stands for the Owner among the permissions below: no role can be given it. */
const OWNER = 'owner';

/**
 * What each page needs: any one of the listed permissions; an empty list is
 * for everyone. The server decides for real (server RFC 0021); this only keeps
 * people away from pages that would answer "not allowed". A page takes the
 * longest path that starts it, so a page that is missing here is caught by the
 * test, and denied.
 */
const PAGES: Record<string, string[]> = {
	'/': [],
	'/orders': ['order.view'],
	'/store-sales': ['store_sale.view'],
	'/store-sales/new': ['store_sale.manage'],
	'/receivables': ['receivable.view'],
	'/marketplace/orders': ['marketplace.view'],
	'/marketplace/wallet': ['cash.view'],
	'/refunds': ['order.view'],
	'/delivery-trips': ['delivery.manage', 'delivery.deposit'],
	'/delivery-trips/new': ['delivery.manage'],
	'/drivers': ['delivery.manage'],
	'/customers': ['customer.view'],

	'/banners': ['banner.manage'],
	'/promotions': ['promotion.view'],
	'/promotions/new': ['promotion.manage'],
	'/flash-sales': ['promotion.view'],
	'/flash-sales/new': ['promotion.manage'],
	'/reviews': ['review.manage'],

	'/categories': ['product.view'],
	'/products': ['product.view'],
	'/products/new': ['product.manage'],
	'/units': ['product.view'],
	// Its address and store courier are settings too.
	'/branches': ['branch.manage', 'settings.manage'],
	'/warehouses': ['warehouse.manage'],
	'/suppliers': ['supplier.manage', 'purchase.view'],
	'/expense-categories': ['cash.view'],

	'/stocks': ['stock.view'],
	'/stock-movements': ['stock.view'],
	'/stock-adjustments': ['stock.view'],
	'/stock-adjustments/new': ['stock.adjust'],
	'/stock-opnames': ['stock.view'],
	'/stock-transfers': ['stock.view'],
	'/stock-transfers/new': ['stock.transfer'],

	'/purchases': ['purchase.view'],
	'/purchases/new': ['purchase.manage'],
	'/purchase-returns': ['purchase.view'],
	'/purchase-returns/new': ['purchase.manage'],
	'/payables': ['purchase.view'],

	'/cash-accounts': ['cash.view'],
	'/cash-transactions': ['cash.view'],
	'/payouts': ['cash.view'],
	'/payouts/new': ['cash.manage'],
	'/bank-reconciliations': ['cash.view'],

	'/accounting': ['ledger.view'],
	'/accounts': ['ledger.view'],
	'/journals': ['ledger.view'],
	'/journals/new': ['ledger.manage'],
	'/general-ledger': ['ledger.view'],
	'/trial-balance': ['ledger.view'],
	'/income-statement': ['ledger.view'],
	'/balance-sheet': ['ledger.view'],
	'/cash-flow': ['ledger.view'],
	'/period-closing': ['ledger.view'],

	'/users': ['user.manage'],
	'/roles': ['role.manage'],
	'/audit-logs': ['audit.view'],

	'/reports': ['report.sales', 'report.finance', 'report.stock', 'report.purchase'],
	'/reports/profit': ['report.finance'],
	'/reports/gateway': ['report.finance'],
	'/reports/stock': ['report.stock'],
	'/reports/purchases': ['report.purchase'],
	'/reports/payables': ['report.purchase'],

	'/settings': ['settings.manage', 'ledger.view', 'cash.view', 'integration.manage'],
	'/settings/general': ['settings.manage'],
	'/settings/storefront': ['settings.manage'],
	'/settings/seo': ['settings.manage'],
	'/settings/shipping': ['settings.manage'],
	'/settings/payments': ['settings.manage', 'cash.view'],
	'/settings/shopee': ['integration.manage'],
	'/settings/email': ['settings.manage'],
	'/settings/loyalty': ['settings.manage'],
	'/settings/accounting': ['ledger.view'],
	'/settings/numbering': ['settings.manage'],
	'/settings/storage': [OWNER],
	'/settings/data': [OWNER]
};

/** Money of the whole company: not for someone of a few branches, though their role covers it. */
const COMPANY = ['/payouts', '/bank-reconciliations', '/reports/gateway', '/settings'];

/** What a table report needs, by its code; the same rule as the server. */
export function reportPermission(code: string): string {
	if (
		[
			'payments',
			'cash-book',
			'cash-flow',
			'expenses',
			'tax-vat',
			'receivable-aging',
			'receivable-payments',
			'refunds'
		].includes(code)
	) {
		return 'report.finance';
	}
	if (code.startsWith('stock-')) return 'report.stock';
	if (code.startsWith('purchases-')) return 'report.purchase';
	return 'report.sales';
}

/** The permissions that open a page, any of them; undefined when no page is known there. */
export function pageNeeds(pathname: string): string[] | undefined {
	let path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
	if (path === '/') return PAGES['/'];
	if (PAGES[path]) return PAGES[path];
	const report = /^\/reports\/([^/]+)$/.exec(path);
	if (report) return [reportPermission(report[1])];
	while (path.lastIndexOf('/') > 0) {
		path = path.slice(0, path.lastIndexOf('/'));
		if (PAGES[path]) return PAGES[path];
	}
	return undefined;
}

export function mayOpen(admin: Holder, href: string): boolean {
	const path = href.split(/[?#]/)[0];
	const needs = pageNeeds(path);
	if (!admin || !needs) return false;
	if (!companyWide(admin) && COMPANY.some((p) => path === p || path.startsWith(`${p}/`))) {
		return false;
	}
	if (needs.includes(OWNER)) return admin.role?.code === 'owner';
	return needs.length === 0 || holds(admin, ...needs);
}

/** Someone whose only work is driving: they belong in the driver app. */
export const onlyDrives = (admin: Holder): boolean =>
	!!admin && admin.permissions.length > 0 && admin.permissions.every((p) => p === 'delivery.drive');

/** The menu without what the user cannot open; a group with nothing left goes too. */
export function visibleGroups(admin: Holder, groups: NavGroup[]): NavGroup[] {
	return groups
		.map((g) => ({ ...g, items: g.items.filter((i) => i.soon || mayOpen(admin, i.href)) }))
		.filter((g) => g.items.length > 0);
}
