import { describe, expect, it } from 'vitest';
import { discountPercent, formatRupiah } from './format';

describe('formatRupiah', () => {
	it.each([
		[0, 'Rp 0'],
		[1500, 'Rp 1.500'],
		[150000, 'Rp 150.000'],
		[1250000.6, 'Rp 1.250.001']
	])('formats %d', (value, want) => {
		// Intl puts a non-breaking space after "Rp".
		expect(formatRupiah(value).replace(/\u00a0/g, ' ')).toBe(want);
	});
});

describe('discountPercent', () => {
	it.each([
		[75000, 100000, 25],
		[66667, 100000, 33],
		[100000, 100000, 0],
		[120000, 100000, 0],
		[50000, 0, 0]
	])('price %d of %d is %d%% off', (price, original, want) => {
		expect(discountPercent(price, original)).toBe(want);
	});
});
