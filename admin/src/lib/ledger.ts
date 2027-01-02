import type {
	JournalInput,
	JournalSource,
	LedgerAccount,
	LedgerAccountType,
	Locale
} from '@sa-ecommerce/api';
import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';

// Accounting (server RFC 0017). Amounts are decimal strings and may have cents.

export const ACCOUNT_CLASSES = [
	'asset',
	'liability',
	'equity',
	'income',
	'cogs',
	'expense',
	'other'
] as const;
export type AccountClass = (typeof ACCOUNT_CLASSES)[number];

/** Every account type and the class it is listed under, in statement order. */
export const TYPE_CLASS: Record<LedgerAccountType, AccountClass> = {
	cash_bank: 'asset',
	receivable: 'asset',
	inventory: 'asset',
	other_asset: 'asset',
	fixed_asset: 'asset',
	payable: 'liability',
	other_liability: 'liability',
	long_term_liability: 'liability',
	equity: 'equity',
	income: 'income',
	cogs: 'cogs',
	expense: 'expense',
	other_income: 'other',
	other_expense: 'other'
};

/** Types an admin can choose: cash accounts are added under Cash & Bank. */
export const ACCOUNT_TYPES = (Object.keys(TYPE_CLASS) as LedgerAccountType[]).filter(
	(k) => k !== 'cash_bank'
);

export const JOURNAL_SOURCES: JournalSource[] = [
	'manual',
	'opening_balance',
	'order_payment',
	'order_stock',
	'order_delivered',
	'order_cancelled',
	'order_refund',
	'store_sale',
	'store_sale_return',
	'receivable_payment',
	'marketplace_order',
	'marketplace_settlement',
	'marketplace_return',
	'clearing_settlement',
	'purchase',
	'purchase_return',
	'supplier_payment',
	'cash_transaction',
	'cash_opening',
	'stock_adjustment',
	'stock_opname',
	'stock_transfer',
	'year_closing'
];

/** The English name when there is one and the admin is in English. */
export const accountName = (a: { name: string; name_en: string }, locale: Locale): string =>
	(locale === 'en' && a.name_en) || a.name;

/** What it takes to list an account and find it. */
export type AccountOption = Pick<LedgerAccount, 'id' | 'code' | 'name' | 'name_en' | 'type'>;

/** Accounts by class, leaving out empty classes; their order within a class stays. */
export function byClass<A extends AccountOption>(
	accounts: A[]
): { key: AccountClass; accounts: A[] }[] {
	return ACCOUNT_CLASSES.map((key) => ({
		key,
		accounts: accounts.filter((a) => TYPE_CLASS[a.type] === key)
	})).filter((g) => g.accounts.length > 0);
}

/** Accounts whose code or name, in either language, holds every word of `q`. */
export function findAccounts<A extends AccountOption>(accounts: A[], q: string): A[] {
	const words = q.toLowerCase().split(/\s+/).filter(Boolean);
	return accounts.filter((a) => {
		// The code also without its dash: 11101 finds 1-1101.
		const text = `${a.code} ${a.code.replace(/\W/g, '')} ${a.name} ${a.name_en}`.toLowerCase();
		return words.every((w) => text.includes(w));
	});
}

/** Whether a debit adds to the balance of this type of account; a credit does the opposite. */
export const debitAdds = (type: LedgerAccountType): boolean =>
	['asset', 'cogs', 'expense'].includes(TYPE_CLASS[type]) || type === 'other_expense';

/** An account a manual journal may use. */
export const postable = (a: LedgerAccount) => a.is_active && !a.is_controlled;

/**
 * Rupiah typed by the admin, "1.234.567,50", as the API wants it: "1234567.50".
 * "" when empty; null when it is not an amount.
 */
export function amountInput(s: string): string | null {
	const v = s.trim().replace(/^rp\s*/i, '');
	if (!v) return '';
	return /^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(v)
		? v.replaceAll('.', '').replace(',', '.')
		: null;
}

/** An API amount in cents, so sums stay exact. */
export function cents(amount: string): bigint {
	const [whole, part = ''] = amount.replace('-', '').split('.');
	const n = BigInt((whole || '0') + part.slice(0, 2).padEnd(2, '0'));
	return amount.startsWith('-') ? -n : n;
}

export function fromCents(n: bigint): string {
	const abs = (n < 0n ? -n : n).toString().padStart(3, '0');
	const part = abs.slice(-2);
	return (n < 0n ? '-' : '') + abs.slice(0, -2) + (part === '00' ? '' : `.${part}`);
}

const whole = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	maximumFractionDigits: 0
});

/**
 * "1234.5" as "Rp 1.234,50"; no decimals on whole rupiah. Rupiah reads the
 * Indonesian way in both languages, like formatRupiah.
 */
export function formatLedger(amount: string): string {
	const n = cents(amount);
	const abs = n < 0n ? -n : n;
	const part = abs % 100n;
	return (
		(n < 0n ? '-' : '') +
		whole.format(abs / 100n) +
		(part ? `,${part.toString().padStart(2, '0')}` : '')
	);
}

export type MonthStatus =
	'before' | 'closed' | 'ready' | 'blocked' | 'running' | 'queued' | 'future';

export interface ClosingBooks {
	/** Days, as "2027-01-01"; empty when there is none. */
	start: string;
	closedThrough: string;
	today: string;
	/** The month next in line and whether it may be closed. */
	next: string;
	ready: boolean;
}

/** A fiscal year is named after the calendar year it starts in. */
export function fiscalYearOf(day: string, startMonth: number): number {
	const [year, month] = day.split('-').map(Number);
	return month < startMonth ? year - 1 : year;
}

/** The first month of a fiscal year: "2026-04". */
export const fiscalStart = (year: number, startMonth: number): string =>
	`${year}-${String(startMonth).padStart(2, '0')}`;

/** Twelve months from the first one, "2026-04". */
export function twelveMonths(first: string): string[] {
	const [year, month] = first.split('-').map(Number);
	return Array.from({ length: 12 }, (_, i) =>
		new Date(Date.UTC(year, month - 1 + i, 1)).toISOString().slice(0, 7)
	);
}

/** "2026", or "Apr 2026 – Mar 2027" when the year does not start in January. */
export function fiscalName(year: number, startMonth: number, locale: Locale): string {
	if (startMonth === 1) return String(year);
	const months = twelveMonths(fiscalStart(year, startMonth));
	return `${formatMonth(months[0], locale, 'short')} – ${formatMonth(months[11], locale, 'short')}`;
}

/** Where each of the twelve months from first ("2027-01") stands. */
export function closingMonths(
	first: string,
	b: ClosingBooks
): { month: string; status: MonthStatus }[] {
	const [start, closed, now] = [b.start, b.closedThrough, b.today].map((d) => d.slice(0, 7));
	return twelveMonths(first).map((month) => {
		let status: MonthStatus = 'queued';
		if (start && month < start) status = 'before';
		else if (month <= closed) status = 'closed';
		else if (month > now || !b.next) status = 'future';
		else if (month === now) status = 'running';
		else if (month === b.next) status = b.ready ? 'ready' : 'blocked';
		return { month, status };
	});
}

export interface JournalLineDraft {
	key: number;
	accountId: string;
	/** '' is the company. */
	branchId: string;
	memo: string;
	debit: string;
	credit: string;
}

let seq = 0;
export const newJournalLine = (over: Partial<JournalLineDraft> = {}): JournalLineDraft => ({
	key: ++seq,
	accountId: '',
	branchId: '',
	memo: '',
	debit: '',
	credit: '',
	...over
});

const amountOf = (s: string) => cents(amountInput(s) || '0');

export function journalTotals(lines: JournalLineDraft[]): {
	debit: string;
	credit: string;
	/** Debits less credits. */
	difference: string;
} {
	let debit = 0n;
	let credit = 0n;
	for (const l of lines) {
		debit += amountOf(l.debit);
		credit += amountOf(l.credit);
	}
	return {
		debit: fromCents(debit),
		credit: fromCents(credit),
		difference: fromCents(debit - credit)
	};
}

export type JournalLineProblem = 'account' | 'amount' | 'side';

const isBlank = (l: JournalLineDraft) =>
	!l.accountId && !l.memo.trim() && !l.debit.trim() && !l.credit.trim();

/** What is wrong with a line; a line left blank is skipped, not wrong. */
export function lineProblem(l: JournalLineDraft): JournalLineProblem | null {
	if (isBlank(l)) return null;
	if (amountInput(l.debit) === null || amountInput(l.credit) === null) return 'amount';
	if (amountOf(l.debit) > 0n === amountOf(l.credit) > 0n) return 'side';
	return l.accountId ? null : 'account';
}

export function journalLines(lines: JournalLineDraft[]): JournalInput['lines'] {
	return lines
		.filter((l) => !isBlank(l))
		.map((l) => ({
			account_id: l.accountId,
			...(l.branchId ? { branch_id: l.branchId } : {}),
			memo: l.memo.trim(),
			debit: amountInput(l.debit) ?? '',
			credit: amountInput(l.credit) ?? ''
		}));
}

/** A balance split over the debit and credit columns: below 0 is a credit. */
export function sides(balance: string): { debit: string; credit: string } {
	const n = cents(balance);
	return { debit: n > 0n ? balance : '', credit: n < 0n ? fromCents(-n) : '' };
}

/** The period of the same length just before this one. */
export function periodBefore({ from, to }: { from: string; to: string }): {
	from: string;
	to: string;
} {
	const day = 86_400_000;
	const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
	const [a, b] = [Date.parse(from), Date.parse(to)];
	return { from: iso(a - (b - a) - day), to: iso(a - day) };
}

/** "2027-01" as "Januari 2027". */
export function formatMonth(
	month: string,
	locale: Locale,
	style: 'long' | 'short' = 'long'
): string {
	return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
		month: style,
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(`${month}-01T00:00:00Z`));
}
