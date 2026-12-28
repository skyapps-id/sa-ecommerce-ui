import { describe, expect, it } from 'vitest';
import { formatDateTime, formatPriceRange, formatRupiah } from './format';

describe('formatDateTime', () => {
	it('returns a dash for missing or invalid input', () => {
		expect(formatDateTime(undefined)).toBe('-');
		expect(formatDateTime('not-a-date')).toBe('-');
	});

	it('formats an RFC3339 timestamp in Indonesian', () => {
		expect(formatDateTime('2026-12-28T04:54:20Z')).toMatch(/2026/);
		expect(formatDateTime('2026-12-28T04:54:20Z')).toMatch(/Des/);
	});
});

describe('formatRupiah', () => {
	it('formats whole rupiah with thousands dots', () => {
		expect(formatRupiah(150000).replace(/\s/g, ' ')).toBe('Rp 150.000');
	});

	it('shows one price or a range', () => {
		expect(formatPriceRange(75000, 75000).replace(/\s/g, ' ')).toBe('Rp 75.000');
		expect(formatPriceRange(75000, 85000).replace(/\s/g, ' ')).toBe('Rp 75.000 – Rp 85.000');
	});
});
