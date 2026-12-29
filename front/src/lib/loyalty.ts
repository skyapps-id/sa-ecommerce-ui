import type { LoyaltyStatus } from '@sa-ecommerce/api';

/** Medal colours from the lowest tier up; a longer ladder keeps the last one. */
const MEDALS = [
	'from-orange-300 to-orange-700',
	'from-slate-200 to-slate-500',
	'from-amber-200 to-amber-500',
	'from-cyan-200 to-indigo-400'
];

export const medal = (rank: number): string =>
	MEDALS[Math.min(Math.max(rank, 0), MEDALS.length - 1)];

/** How far the shopper is from their tier to the next one, 0–100. */
export function progress(s: Pick<LoyaltyStatus, 'points' | 'tier' | 'next_tier'>): number {
	if (!s.next_tier) return 100;
	const from = s.tier?.min_points ?? 0;
	return Math.round(((s.points - from) / (s.next_tier.min_points - from)) * 100);
}
