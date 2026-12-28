import { describe, expect, it } from 'vitest';
import {
	addMoney,
	compareMoney,
	discountPercent,
	formatPriceRange,
	formatRupiah,
	isPositiveMoney,
	moneyRange,
	parseRupiahInput
} from './money';

const plain = (s: string) => s.replace(/\u00a0/g, ' ');

describe('formatRupiah', () => {
	it.each([
		['0', 'Rp 0'],
		['1500', 'Rp 1.500'],
		['150000', 'Rp 150.000'],
		['150000.00', 'Rp 150.000'],
		// Beyond Number.MAX_SAFE_INTEGER stays exact.
		['9007199254740993', 'Rp 9.007.199.254.740.993']
	])('formats %s', (value, want) => {
		expect(plain(formatRupiah(value))).toBe(want);
	});

	it('shows one price or a range', () => {
		expect(plain(formatPriceRange('75000', '75000.00'))).toBe('Rp 75.000');
		expect(plain(formatPriceRange('75000', '85000'))).toBe('Rp 75.000 – Rp 85.000');
	});
});

describe('compare', () => {
	it('compares by value, not text', () => {
		expect(compareMoney('9000', '10000')).toBe(-1);
		expect(compareMoney('10000.00', '10000')).toBe(0);
		expect(moneyRange(['85000', '9000', '100000'])).toEqual({ min: '9000', max: '100000' });
		expect(isPositiveMoney('0')).toBe(false);
		expect(isPositiveMoney('1')).toBe(true);
	});
});

describe('discountPercent', () => {
	it.each([
		['75000', '100000', 25],
		['66667', '100000', 33],
		['100000', '100000', 0],
		['120000', '100000', 0],
		['50000', '0', 0]
	])('%s of %s is %d%% off', (price, original, want) => {
		expect(discountPercent(price, original)).toBe(want);
	});
});

describe('parseRupiahInput', () => {
	it.each([
		['75000', '75000'],
		['75.000', '75000'],
		['Rp 1.250.000', '1250000'],
		['75.000,50', '75000.50'],
		['', '']
	])('%s -> %s', (text, want) => {
		expect(parseRupiahInput(text)).toBe(want);
	});
});

describe('addMoney', () => {
	it('adds whole rupiah exactly', () => {
		expect(addMoney('175000', '18000')).toBe('193000');
		expect(addMoney('9007199254740993', '0')).toBe('9007199254740993');
		expect(addMoney('5000.00', '')).toBe('5000');
	});
});
