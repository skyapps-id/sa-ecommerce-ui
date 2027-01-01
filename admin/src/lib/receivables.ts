import type { OpenSale, Receivable } from '@sa-ecommerce/api';
import { moneyInput } from './purchasing';

/** Whole days between two dates; negative when `to` is earlier. */
export const daysBetween = (from: string, to: string): number =>
	Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** A date some days later, as YYYY-MM-DD. */
export const addDays = (date: string, days: number): string =>
	new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

/** The branches a customer owes, in the order of their sales. */
export function owedBranches(sales: OpenSale[]): { id: string; name: string }[] {
	const seen = new Map<string, string>();
	for (const s of sales) if (!seen.has(s.branch_id)) seen.set(s.branch_id, s.branch);
	return [...seen].map(([id, name]) => ({ id, name }));
}

/** What was typed per sale, as the API wants it; blank and zero are left out. */
export const allocationsOf = (typed: Record<string, string>) =>
	Object.entries(typed)
		.map(([store_sale_id, v]) => ({ store_sale_id, amount: moneyInput(v) }))
		.filter((a) => Number(a.amount) > 0);

/** An amount over sales in their order, each up to what it still owes, as typed per sale. */
export function spread(
	amount: number,
	sales: Pick<OpenSale, 'id' | 'owed_amount'>[]
): Record<string, string> {
	const out: Record<string, string> = {};
	let left = amount;
	for (const s of sales) {
		if (left <= 0) break;
		const take = Math.min(left, Number(s.owed_amount));
		out[s.id] = String(take);
		left -= take;
	}
	return out;
}

const phoneKey = (s: string) => s.replace(/\D/g, '').replace(/^62/, '0');

/** Who matches by name or phone, however the phone is written; everyone when nothing is typed. */
export function findDebtors<T extends Pick<Receivable, 'customer' | 'phone'>>(
	rows: T[],
	query: string
): T[] {
	const text = query.trim().toLowerCase();
	if (!text) return rows;
	const phone = /^[+\d\s().-]+$/.test(text) ? phoneKey(text) : '';
	return rows.filter(
		(r) => r.customer.toLowerCase().includes(text) || (!!phone && phoneKey(r.phone).includes(phone))
	);
}

/** Queries that change when a sale on credit or a payment does. */
export const RECEIVABLE_KEYS = ['receivables', 'store-sales', 'cash', 'reports'];
