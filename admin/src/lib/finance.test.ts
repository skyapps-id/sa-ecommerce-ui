import { describe, expect, it } from 'vitest';
import type { CashAccount, ClearingItem } from '@sa-ecommerce/api';
import { accountLabel, byDate, payoutTotals, periodRange, signedMoneyInput } from './finance';

const item = (over: Partial<ClearingItem>): ClearingItem => ({
	kind: 'payment',
	id: '1',
	channel_id: 'c',
	channel: 'QRIS',
	order_no: 'SA-1',
	date: '2026-12-28',
	amount: '100000',
	fee: '700',
	...over
});

describe('signedMoneyInput', () => {
	it('keeps a leading minus', () => {
		expect(signedMoneyInput('-150.000')).toBe('-150000');
		expect(signedMoneyInput('150.000')).toBe('150000');
		expect(signedMoneyInput('-0')).toBe('0');
		expect(signedMoneyInput('-')).toBe('');
		expect(signedMoneyInput('abc')).toBe('');
	});
});

describe('payoutTotals', () => {
	it('takes refunds off the gross', () => {
		expect(payoutTotals([item({}), item({ kind: 'refund', amount: '-40000', fee: '0' })])).toEqual({
			gross: 60000,
			fee: 700
		});
	});
	it('never expects a fee below 0', () => {
		expect(payoutTotals([item({ fee: '-5' })]).fee).toBe(0);
	});
});

it('groups items by date', () => {
	const groups = byDate([item({}), item({ id: '2' }), item({ id: '3', date: '2026-12-29' })]);
	expect(groups.map((g) => [g.date, g.items.length])).toEqual([
		['2026-12-28', 2],
		['2026-12-29', 1]
	]);
});

it('adds the code only to accounts sharing a name', () => {
	const acc = (id: string, name: string) => ({ id, name, code: `C${id}` }) as CashAccount;
	const all = [acc('1', 'BCA'), acc('2', 'BCA'), acc('3', 'Kas')];
	expect(all.map((a) => accountLabel(a, all))).toEqual(['BCA (C1)', 'BCA (C2)', 'Kas']);
});

it('turns a period into dates, across a year end', () => {
	expect(periodRange('week', '2027-01-03')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
	expect(periodRange('month', '2026-12-29')).toEqual({ from: '2026-12-01', to: '2026-12-29' });
	expect(periodRange('lastMonth', '2027-01-15')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
	expect(periodRange('year', '2026-12-29')).toEqual({ from: '2026-01-01', to: '2026-12-29' });
	expect(periodRange('all', '2026-12-29')).toEqual({ from: '', to: '' });
});
