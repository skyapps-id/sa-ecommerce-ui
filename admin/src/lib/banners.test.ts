import { describe, expect, it } from 'vitest';
import { bannerState, fromLocalInput, moved, toLocalInput } from './banners';

describe('bannerState', () => {
	const now = new Date('2026-12-28T12:00:00Z');
	it('reads the flags and the schedule', () => {
		expect(bannerState({ is_active: false, is_live: false, starts_at: null }, now)).toBe(
			'inactive'
		);
		expect(bannerState({ is_active: true, is_live: true, starts_at: null }, now)).toBe('live');
		expect(
			bannerState({ is_active: true, is_live: false, starts_at: '2027-01-01T00:00:00Z' }, now)
		).toBe('scheduled');
		expect(
			bannerState({ is_active: true, is_live: false, starts_at: '2026-12-01T00:00:00Z' }, now)
		).toBe('ended');
	});
});

describe('datetime-local', () => {
	it('round-trips through local time', () => {
		const iso = '2026-12-31T17:00:00.000Z';
		expect(fromLocalInput(toLocalInput(iso))).toBe(iso);
	});
	it('treats empty and invalid as no bound', () => {
		expect(toLocalInput(null)).toBe('');
		expect(toLocalInput('nope')).toBe('');
		expect(fromLocalInput('')).toBeNull();
	});
});

describe('moved', () => {
	it('swaps with the neighbour and stops at the ends', () => {
		expect(moved(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
		expect(moved(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
		expect(moved(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
		expect(moved(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
	});
});
