import { describe, expect, it } from 'vitest';
import { formatDateTime } from './format';

describe('formatDateTime', () => {
	it('returns a dash for missing or invalid input', () => {
		expect(formatDateTime(undefined)).toBe('-');
		expect(formatDateTime('not-a-date')).toBe('-');
	});

	it('formats an RFC3339 timestamp in Indonesian', () => {
		expect(formatDateTime('2026-12-28T04:54:20Z')).toMatch(/2026/);
		expect(formatDateTime('2026-12-28T04:54:20Z')).toMatch(/Des/);
		expect(formatDateTime('2026-12-28T04:54:20Z', 'en')).toMatch(/Dec/);
	});
});
