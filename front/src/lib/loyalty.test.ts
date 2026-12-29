import { describe, expect, it } from 'vitest';
import { medal, progress } from './loyalty';

const tier = (min_points: number) => ({ id: `${min_points}`, name: `T${min_points}`, min_points });

describe('progress', () => {
	it('counts from the current tier, not from zero', () => {
		expect(progress({ points: 47, tier: tier(0), next_tier: tier(100) })).toBe(47);
		expect(progress({ points: 300, tier: tier(100), next_tier: tier(500) })).toBe(50);
	});
	it('is full at the top', () => {
		expect(progress({ points: 9000, tier: tier(1000), next_tier: null })).toBe(100);
	});
});

describe('medal', () => {
	it('keeps the last colour for a longer ladder', () => {
		expect(medal(9)).toBe(medal(3));
		expect(medal(0)).not.toBe(medal(1));
	});
});
