import { describe, expect, it } from 'vitest';
import { holds } from '@sa-ecommerce/ui/access.js';
import { mayOpen, onlyDrives, pageNeeds, visibleGroups } from './access';
import { navGroups } from './nav';

const user = (...permissions: string[]) => ({ permissions });

describe('pageNeeds', () => {
	it.each([
		['/', []],
		['/orders/SA-1/print', ['order.view']],
		['/store-sales/new', ['store_sale.manage']],
		['/store-sales/01a/print', ['store_sale.view']],
		['/receivables/01a', ['receivable.view']],
		['/marketplace/orders/01a', ['marketplace.view']],
		['/marketplace/wallet', ['cash.view']],
		['/settings/shopee', ['integration.manage']],
		['/reports/receivable-aging', ['report.finance']],
		['/reports/refunds', ['report.finance']],
		['/reports/purchases-payments', ['report.purchase']],
		['/products/new', ['product.manage']],
		['/products/01a', ['product.view']],
		['/products/', ['product.view']],
		['/promotions/01a/vouchers', ['promotion.view']],
		['/reports/profit', ['report.finance']],
		['/reports/stock-low', ['report.stock']],
		['/reports/purchases-by-product', ['report.purchase']],
		['/reports/loyalty-points', ['report.sales']],
		['/nowhere', undefined]
	])('%s needs %j', (path, want) => {
		expect(pageNeeds(path)).toEqual(want);
	});

	it('knows every page of the dashboard', () => {
		const pages = Object.keys(import.meta.glob('../routes/**/+page.svelte'))
			.map((f) => f.replace('../routes', '').replace('/+page.svelte', '') || '/')
			.filter((p) => p !== '/login');
		expect(pages.length).toBeGreaterThan(50);
		expect(pages.filter((p) => !pageNeeds(p))).toEqual([]);
	});
});

describe('mayOpen', () => {
	it.each([
		['a signed-out visitor', null, '/', false],
		['a user without a role on the home page', user(), '/', true],
		['a user without a role on orders', user(), '/orders', false],
		['one of several permissions', user('cash.view'), '/settings/payments', true],
		['a filter in the link', user('order.view'), '/orders?status=PAID', true],
		['view without manage', user('product.view'), '/products/new', false],
		['an unknown page', user('order.view'), '/nowhere', false]
	])('%s', (_, admin, href, want) => {
		expect(mayOpen(admin, href)).toBe(want);
	});
});

it('keeps what every branch shares from someone of a few branches', () => {
	const few = {
		...user('product.view', 'product.manage', 'cash.view', 'settings.manage', 'ledger.view'),
		all_branches: false
	};
	expect(mayOpen(few, '/products')).toBe(true);
	expect(mayOpen(few, '/products/new')).toBe(false);
	expect(mayOpen(few, '/cash-accounts')).toBe(true);
	for (const p of ['/payouts/new', '/bank-reconciliations', '/settings', '/settings/shipping']) {
		expect(mayOpen(few, p)).toBe(false);
	}
	expect(visibleGroups(few, navGroups).map((g) => g.label)).toEqual(['masterData', 'finance']);
	expect(mayOpen({ ...few, all_branches: true }, '/settings/shipping')).toBe(true);
});

it('leaves the data page to the Owner', () => {
	const role = (code: 'owner' | 'manager') => ({
		...user('settings.manage'),
		role: { id: '1', code, name: code }
	});
	expect(mayOpen(role('owner'), '/settings/data')).toBe(true);
	expect(mayOpen(role('manager'), '/settings/data')).toBe(false);
	expect(mayOpen(role('owner'), '/settings/storage')).toBe(true);
	expect(mayOpen(user('settings.manage', 'settings.integration'), '/settings/storage')).toBe(false);
	expect(mayOpen(user('settings.manage'), '/settings/data')).toBe(false);
});

describe('onlyDrives', () => {
	it.each([
		['a driver', user('delivery.drive'), true],
		['a driver who also packs', user('delivery.drive', 'order.view'), false],
		['a user without a role', user(), false],
		['nobody', null, false]
	])('%s', (_, admin, want) => {
		expect(onlyDrives(admin)).toBe(want);
	});
});

describe('visibleGroups', () => {
	it('hides items and empty groups', () => {
		const got = visibleGroups(user('order.view', 'stock.view'), navGroups);
		expect(got.map((g) => g.label)).toEqual(['sales', 'inventory']);
		expect(got[0].items.map((i) => i.label)).toEqual(['orders', 'refunds']);
	});

	it('shows nothing to a user without a role', () => {
		expect(visibleGroups(user(), navGroups)).toEqual([]);
	});
});

it('holds is true for any of the permissions', () => {
	expect(holds(user('a', 'b'), 'x', 'b')).toBe(true);
	expect(holds(user('a'), 'x')).toBe(false);
	expect(holds(null, 'a')).toBe(false);
});
