import { expect, it } from 'vitest';
import { deduct, percentOf, validPeriod } from './reports';

it.each([
	['2026-12-01', '2026-12-29', true],
	['2026-12-29', '2026-12-29', true],
	['2026-01-01', '2026-12-31', true],
	['2026-01-01', '2027-01-02', false],
	['2026-12-29', '2026-12-28', false],
	['', '2026-12-28', false],
	['2026-12-28', '', false]
])('period %s to %s valid: %s', (from, to, want) => {
	expect(validPeriod({ from, to })).toBe(want);
});

it('shows a share of a positive total only', () => {
	expect(percentOf('125', '1000', 'id')).toBe('12,5');
	expect(percentOf('-50', '1000', 'en')).toBe('-5');
	expect(percentOf('5', '0', 'id')).toBeNull();
	expect(percentOf('5', '-10', 'id')).toBeNull();
});

it('turns a cost into a deduction', () => {
	expect(deduct('5000')).toBe('-5000');
	expect(deduct('-5000')).toBe('5000');
	expect(deduct('0')).toBe('0');
});
