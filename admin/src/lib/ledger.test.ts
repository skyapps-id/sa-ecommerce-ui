import { describe, expect, it } from 'vitest';
import type { LedgerAccount } from '@sa-ecommerce/api';
import {
	accountName,
	amountInput,
	byClass,
	cents,
	closingMonths,
	debitAdds,
	findAccounts,
	fiscalName,
	fiscalYearOf,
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
		closingMonths('2027-01', { ...books, next: '2027-02', ready: false, ...more }).map(
			(m) => m.status
		);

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
		const months = closingMonths('2027-01', {
			start: '2027-01-01',
			closedThrough: '',
			today: '2026-12-30',
			next: '',
			ready: false
		});
		expect(new Set(months.map((m) => m.status))).toEqual(new Set(['future']));
		expect(months[0].month).toBe('2027-01');
	});

	it('follows a fiscal year into the next calendar year', () => {
		const months = closingMonths('2026-04', { ...books, next: '', ready: false });
		expect([months[0].month, months[11].month]).toEqual(['2026-04', '2027-03']);
	});
});

it('names a fiscal year after the year it starts in', () => {
	expect([fiscalYearOf('2027-03-31', 4), fiscalYearOf('2027-04-01', 4)]).toEqual([2026, 2027]);
	expect(fiscalYearOf('2027-01-01', 1)).toBe(2027);
	expect(fiscalName(2026, 1, 'id')).toBe('2026');
	expect(fiscalName(2026, 4, 'id')).toBe('Apr 2026 – Mar 2027');
});

it('knows which side adds to an account', () => {
	expect(
		['cash_bank', 'cogs', 'expense', 'other_expense'].every((k) => debitAdds(k as never))
	).toBe(true);
	expect(['payable', 'equity', 'income', 'other_income'].some((k) => debitAdds(k as never))).toBe(
		false
	);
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
	it('names the branch of a line that has one', () => {
		const [a, b] = journalLines([
			newJournalLine({ accountId: 'a', debit: '5', branchId: 'x' }),
			newJournalLine({ accountId: 'b', credit: '5' })
		]);
		expect(a.branch_id).toBe('x');
		expect(b).not.toHaveProperty('branch_id');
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

it('finds accounts by code or by name in either language', () => {
	const a = (code: string, name: string, name_en = '') =>
		({ code, name, name_en }) as LedgerAccount;
	const list = [
		a('1-1101', 'Rekening BCA'),
		a('6-2005', 'Sewa', 'Rent'),
		a('6-2009', 'Biaya Bank & Admin', 'Bank & Admin Fees')
	];
	const codes = (q: string) => findAccounts(list, q).map((x) => x.code);
	expect(codes('  ')).toHaveLength(3);
	expect(codes('6-20')).toEqual(['6-2005', '6-2009']);
	expect(codes('11101')).toEqual(['1-1101']);
	expect(codes('RENT')).toEqual(['6-2005']);
	expect(codes('admin biaya')).toEqual(['6-2009']);
	expect(codes('zzz')).toEqual([]);
});
