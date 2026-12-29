import type { CashAccount, ClearingItem } from '@sa-ecommerce/api';
import { moneyInput } from './purchasing';

/** Like moneyInput, but a leading minus is allowed: an overdrawn bank balance. */
export function signedMoneyInput(s: string): string {
	const v = s.trim();
	const negative = /^[-−]/.test(v);
	const n = moneyInput(negative ? v.slice(1) : v);
	return negative && n && n !== '0' ? `-${n}` : n;
}

/** The account's name, with its code when another account has the same name. */
export function accountLabel(a: CashAccount, all: CashAccount[]): string {
	return all.some((x) => x.id !== a.id && x.name === a.name) ? `${a.name} (${a.code})` : a.name;
}

export const itemKey = (i: Pick<ClearingItem, 'kind' | 'id'>) => `${i.kind}:${i.id}`;

/** Totals of the chosen payout items; refunds are negative. The expected fee is never below 0. */
export function payoutTotals(items: ClearingItem[]): { gross: number; fee: number } {
	return {
		gross: items.reduce((s, i) => s + Number(i.amount), 0),
		fee: Math.max(
			0,
			items.reduce((s, i) => s + Number(i.fee), 0)
		)
	};
}

/** Items grouped by date, keeping their order. */
export function byDate(items: ClearingItem[]): { date: string; items: ClearingItem[] }[] {
	const groups: { date: string; items: ClearingItem[] }[] = [];
	for (const item of items) {
		const last = groups.at(-1);
		if (last?.date === item.date) last.items.push(item);
		else groups.push({ date: item.date, items: [item] });
	}
	return groups;
}

/** "doku" -> "Doku". */
export const providerName = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);

export type Period = 'all' | 'today' | 'week' | 'month' | 'lastMonth' | 'year';

/** First and last business date of a period; "" leaves that side open. */
export function periodRange(period: Period, today: string): { from: string; to: string } {
	const [y, m, d] = today.split('-').map(Number);
	const iso = (month: number, day: number) =>
		new Date(Date.UTC(y, month, day)).toISOString().slice(0, 10);
	switch (period) {
		case 'today':
			return { from: today, to: today };
		case 'week':
			return { from: iso(m - 1, d - 6), to: today };
		case 'month':
			return { from: iso(m - 1, 1), to: today };
		case 'year':
			return { from: `${y}-01-01`, to: today };
		case 'lastMonth':
			return { from: iso(m - 2, 1), to: iso(m - 1, 0) };
		default:
			return { from: '', to: '' };
	}
}
