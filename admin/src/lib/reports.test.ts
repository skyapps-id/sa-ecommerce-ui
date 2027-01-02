import { describe, expect, it } from 'vitest';
import { en } from './i18n/en';
import { id } from './i18n/id';
import { deduct, percentOf, reportCell, saleHref, validPeriod } from './reports';

it.each([
	['2026-12-01', '2026-12-29', true],
	['2026-12-29', '2026-12-29', true],
	['2026-01-01', '2026-12-31', true],
	['2026-01-01', '2027-01-02', false],
	['2026-12-29', '2026-12-28', false],
	['', '2026-12-28', false],
	['2026-12-28', '', false]
])('period %s to %s valid: %s', (from, to, want) => {
	expect(validPeriod({ from, to })).toBe(want);
});

it('shows a share of a positive total only', () => {
	expect(percentOf('125', '1000', 'id')).toBe('12,5');
	expect(percentOf('-50', '1000', 'en')).toBe('-5');
	expect(percentOf('5', '0', 'id')).toBeNull();
	expect(percentOf('5', '-10', 'id')).toBeNull();
});

it('turns a cost into a deduction', () => {
	expect(deduct('5000')).toBe('-5000');
	expect(deduct('-5000')).toBe('5000');
	expect(deduct('0')).toBe('0');
});

it.each([
	['money', '-4338.00', '-Rp 4.338'],
	['qty', '5.500', '5,5'],
	['date', '2026-12-29', '29 Des 2026'],
	['percent', '7.7', '7,7%'],
	['rating', '4.5', '4,5'],
	['duration', '45', '45 mnt'],
	['duration', '95', '1 jam 35 mnt'],
	['duration', '1440', '1 hari'],
	['duration', '1620', '1 hari 3 jam'],
	['provider', 'doku', 'Doku'],
	['payout', 'waiting', 'Belum cair'],
	['status', 'SHIPPED', 'Dikirim'],
	['cash_kind', 'opening', 'Saldo awal'],
	['method', 'credit', 'Kredit'],
	['method', 'return', 'Potong retur'],
	['reason', 'damage', 'Rusak'],
	['settlement', 'reduce_debt', 'Potong hutang'],
	['text', '', '-']
] as const)('shows a %s cell', (type, value, want) => {
	expect(reportCell(type, value, id, 'id').replace(/\s/g, ' ')).toBe(want);
});

it('names a period by its grouping', () => {
	expect(reportCell('period', '2026-12-01', id, 'id', 'month')).toBe('Desember 2026');
	expect(reportCell('period', '2026-12-28', id, 'id', 'week')).toBe('Minggu 28 Des 2026');
	expect(Object.keys(en.reports.columns)).toEqual(Object.keys(id.reports.columns));
});

describe('sales channels', () => {
	it('puts channels and store payments in words', () => {
		expect(reportCell('channel', 'store_return', id, 'id')).toBe('Retur offline');
		expect(reportCell('provider', 'store', id, 'id')).toBe('Offline');
		expect(reportCell('provider', 'shopee', id, 'id')).toBe('Shopee');
		expect(reportCell('method', 'shopee', id, 'id')).toBe('Shopee');
		expect(reportCell('method', 'cash', id, 'id')).toBe('Tunai');
		expect(reportCell('method', 'BCA Virtual Account', id, 'id')).toBe('BCA Virtual Account');
	});

	it('opens orders and store sales where they are', () => {
		expect(saleHref('SA-1', 'online')).toBe('/orders/SA-1');
		expect(saleHref('2601', 'shopee')).toBe('/marketplace/orders?search=2601');
		expect(saleHref('2601', 'shopee_return')).toBe('/marketplace/orders?search=2601');
		expect(saleHref('SA-1')).toBe('/orders/SA-1');
		expect(saleHref('RO-1', 'store_return')).toBe('/store-sales?search=RO-1');
	});
});
