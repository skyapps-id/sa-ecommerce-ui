import { describe, expect, it } from 'vitest';
import type { LedgerAccount } from '@sa-ecommerce/api';
import {
	accountName,
	amountInput,
	byClass,
	cents,
	closingMonths,
	formatLedger,
	formatMonth,
	fromCents,
	journalLines,
	journalTotals,
	lineProblem,
	newJournalLine,
	periodBefore,
	sides
} from './ledger';

it('reads amounts the Indonesian way', () => {
	expect(amountInput('1.234.567,5')).toBe('1234567.5');
	expect(amountInput('Rp 5000')).toBe('5000');
	expect(amountInput(' ')).toBe('');
	for (const bad of ['1.5', '-5', 'abc', '1,234', '1.23.456']) expect(amountInput(bad)).toBeNull();
});

it('keeps cents exact', () => {
	expect(cents('-1234.5')).toBe(-123450n);
	expect(cents('90071992547409.93')).toBe(9007199254740993n);
	expect(fromCents(-5n)).toBe('-0.05');
	expect(fromCents(120000n)).toBe('1200');
});

it('shows cents only when there are any', () => {
	const plain = (s: string) => formatLedger(s).replace(/\u00a0/g, ' ');
	expect(plain('125000.5')).toBe('Rp 125.000,50');
	expect(plain('-0.05')).toBe('-Rp 0,05');
	expect(plain('90071992547409931')).toBe('Rp 90.071.992.547.409.931');
});

describe('closing months', () => {
	const books = { start: '2027-02-10', closedThrough: '', today: '2027-05-03' };
	const of = (more: object) =>
		closingMonths(2027, { ...books, next: '2027-02', ready: false, ...more }).map((m) => m.status);

	it('names where every month stands', () => {
		expect(of({}).slice(0, 6)).toEqual([
			'before',
			'blocked',
			'queued',
			'queued',
			'running',
			'future'
		]);
		expect(of({ ready: true })[1]).toBe('ready');
		expect(of({ closedThrough: '2027-02-28', next: '2027-03' }).slice(1, 3)).toEqual([
			'closed',
			'blocked'
		]);
	});

	it('has nothing to close before the books start', () => {
		const months = closingMonths(2027, {
			start: '2027-01-01',
			closedThrough: '',
			today: '2026-12-30',
			next: '',
			ready: false
		});
		expect(new Set(months.map((m) => m.status))).toEqual(new Set(['future']));
		expect(months[0].month).toBe('2027-01');
	});
});

describe('manual journal', () => {
	const lines = [
		newJournalLine({ accountId: 'a', debit: '0,10' }),
		newJournalLine({ accountId: 'b', debit: '0,20' }),
		newJournalLine({ accountId: 'c', credit: '1.000' }),
		newJournalLine()
	];
	it('sums each side', () => {
		expect(journalTotals(lines)).toEqual({ debit: '0.30', credit: '1000', difference: '-999.70' });
	});
	it('leaves blank lines out', () => {
		expect(journalLines(lines)).toHaveLength(3);
		expect(lineProblem(lines[3])).toBeNull();
	});
	it('names what is wrong with a line', () => {
		expect(lineProblem(newJournalLine({ debit: '5' }))).toBe('account');
		expect(lineProblem(newJournalLine({ accountId: 'a' }))).toBe('side');
		expect(lineProblem(newJournalLine({ accountId: 'a', debit: '5', credit: '5' }))).toBe('side');
		expect(lineProblem(newJournalLine({ accountId: 'a', debit: 'x' }))).toBe('amount');
	});
});

it('splits a balance over two columns', () => {
	expect(sides('-1200.5')).toEqual({ debit: '', credit: '1200.50' });
	expect(sides('7')).toEqual({ debit: '7', credit: '' });
	expect(sides('0')).toEqual({ debit: '', credit: '' });
});

it('takes the period just before, as long as this one', () => {
	expect(periodBefore({ from: '2027-01-01', to: '2027-01-31' })).toEqual({
		from: '2026-12-01',
		to: '2026-12-31'
	});
});

it('groups accounts by class', () => {
	const a = (type: string) => ({ type }) as LedgerAccount;
	expect(byClass([a('expense'), a('cash_bank'), a('inventory')]).map((g) => g.key)).toEqual([
		'asset',
		'expense'
	]);
});

it('names accounts and months in the language', () => {
	expect(accountName({ name: 'Kas', name_en: '' }, 'en')).toBe('Kas');
	expect(accountName({ name: 'Modal', name_en: 'Capital' }, 'en')).toBe('Capital');
	expect(formatMonth('2027-01', 'id')).toBe('Januari 2027');
});
