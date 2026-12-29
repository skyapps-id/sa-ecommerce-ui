import type { LoyaltySettings } from '@sa-ecommerce/api';
import { moneyInput } from './purchasing';

/** A tier as typed; key keeps the row while it is edited. */
export interface TierDraft {
	key: string;
	id: string;
	name: string;
	min: string;
}

export interface LoyaltyForm {
	enabled: boolean;
	amount: string;
	/** The first tier is the lowest and always starts at 0. */
	tiers: TierDraft[];
}

export const MAX_TIERS = 10;

const grouped = new Intl.NumberFormat('id-ID');

export function loyaltyForm(s: LoyaltySettings): LoyaltyForm {
	return {
		enabled: s.enabled,
		amount: grouped.format(Number(s.amount_per_point)),
		tiers: s.tiers.map((t) => ({
			key: t.id,
			id: t.id,
			name: t.name,
			min: grouped.format(t.min_points)
		}))
	};
}

/** What to save. A limit that is not a number becomes -1, which the server rejects on that row. */
export function loyaltyInput(f: LoyaltyForm): LoyaltySettings {
	return {
		enabled: f.enabled,
		amount_per_point: moneyInput(f.amount) || '0',
		tiers: f.tiers.map((t, i) => ({
			id: t.id,
			name: t.name.trim(),
			min_points: i === 0 ? 0 : Number(moneyInput(t.min) || -1)
		}))
	};
}

/** Rupiah of goods that reach a tier; null while the form is incomplete. */
export function spendFor(f: LoyaltyForm, t: TierDraft): string | null {
	const amount = moneyInput(f.amount);
	const min = moneyInput(t.min);
	if (!amount || !min) return null;
	const total = Number(amount) * Number(min);
	return Number.isSafeInteger(total) ? String(total) : null;
}
