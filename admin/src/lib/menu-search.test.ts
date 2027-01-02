import { describe, expect, it } from 'vitest';
import { pageNeeds } from './access';
import { en } from './i18n/en';
import { id } from './i18n/id';
import { menuEntries, searchMenu } from './menu-search';

const entries = menuEntries(id);
const first = (query: string) => searchMenu(entries, query)[0]?.href;

describe('searchMenu', () => {
	it.each([
		['piu', '/receivables'],
		['bon', '/receivables'],
		['hutang', '/payables'],
		['bayar supplier', '/payables'],
		['LABA RUGI', '/income-statement'],
		['stok', '/stocks'],
		['umur piutang', '/reports/receivable-aging'],
		['voucher', '/promotions'],
		['ongkir', '/settings/shipping'],
		['backup', '/settings/data'],
		['pesanan shopee', '/marketplace/orders'],
		['hubungkan shopee', '/settings/shopee'],
		['pasangkan', '/marketplace/orders'],
		['pesanan offline', '/store-sales'],
		['penjualan offline', '/store-sales'],
		['produk shopee', '/marketplace/orders'],
		['saldo shopee', '/marketplace/wallet'],
		['zzz', undefined],
		['  ', undefined]
	])('%s finds %s first', (query, want) => {
		expect(first(query)).toBe(want);
	});

	it('needs every word and keeps to the limit', () => {
		expect(searchMenu(entries, 'piutang zzz')).toEqual([]);
		expect(searchMenu(entries, 's', 5)).toHaveLength(5);
	});

	it('takes characters that mean something in a pattern', () => {
		expect(searchMenu(entries, '(.*')).toEqual([]);
	});

	it('works in English too', () => {
		expect(searchMenu(menuEntries(en), 'receiv')[0].href).toBe('/receivables');
	});
});

it('lists each page once, and only pages that exist', () => {
	const hrefs = entries.map((e) => e.href);
	expect(new Set(hrefs).size).toBe(hrefs.length);
	expect(hrefs.filter((h) => !pageNeeds(h))).toEqual([]);
});
