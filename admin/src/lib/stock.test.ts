import { describe, expect, it } from 'vitest';
import {
	decimalInput,
	expiryState,
	formatCost,
	formatDateRange,
	formatQty,
	formatSigned,
	isBarcode,
	stockLevel,
	stockName,
	todayJakarta
} from './stock';

describe('stock helpers', () => {
	it('formats decimal-string quantities and costs', () => {
		expect(formatQty('1234.500')).toBe('1.234,5');
		expect(formatQty('12', 'en')).toBe('12');
		expect(formatSigned('-3')).toBe('−3');
		expect(formatSigned('5')).toBe('+5');
		expect(formatSigned('0')).toBe('0');
		expect(formatCost('214285.7143').replace(/\s/g, ' ')).toBe('Rp 214.285,71');
		expect(formatCost('9000', 'en').replace(/\s/g, ' ')).toBe('Rp 9.000');
	});

	it('names a variant after its product', () => {
		expect(stockName('Kemeja Flanel', 'M')).toBe('Kemeja Flanel · M');
		expect(stockName('Blender', '')).toBe('Blender');
	});

	it('places a level against the minimum', () => {
		expect(stockLevel('0', '5')).toBe('out');
		expect(stockLevel('-1', '5')).toBe('out');
		expect(stockLevel('5', '5')).toBe('low');
		expect(stockLevel('6', '5')).toBe('ok');
		expect(stockLevel('20', '24')).toBe('low');
	});

	it('tells expired and expiring batches apart', () => {
		expect(expiryState('2026-12-01', '2026-12-29', 90)).toBe('expired');
		expect(expiryState('2027-03-29', '2026-12-29', 90)).toBe('soon');
		expect(expiryState('2027-03-30', '2026-12-29', 90)).toBe('ok');
		expect(expiryState(null, '2026-12-29', 90)).toBe('ok');
	});

	it('reads decimals typed either way', () => {
		expect(decimalInput(' 1,5 ')).toBe('1.5');
		expect(decimalInput('12')).toBe('12');
		expect(decimalInput('-1')).toBe('');
		expect(decimalInput('abc')).toBe('');
	});

	it('takes the business day in Jakarta', () => {
		expect(todayJakarta(new Date('2026-12-28T18:00:00Z'))).toBe('2026-12-29');
	});
});

describe('isBarcode', () => {
	it('takes 8, 12, 13 or 14 digits only', () => {
		for (const s of ['12345670', '036000291452', '8991234567890', '18991234567897'])
			expect(isBarcode(s)).toBe(true);
		for (const s of ['', '1234567', '123456789', 'PRH-019-1', '89912345678AB'])
			expect(isBarcode(s)).toBe(false);
	});
});

it('writes a date range as short as it can', () => {
	const f = (from: string, to: string) =>
		// The spaces around the dash differ between ICU versions.
		formatDateRange(from, to, 'id', '2026-12-30').replace(/\s*–\s*/g, '–');
	expect(f('2026-12-01', '2026-12-15')).toBe('1–15 Des');
	expect(f('2026-11-28', '2026-12-15')).toBe('28 Nov–15 Des');
	expect(f('2025-12-28', '2026-01-02')).toBe('28 Des 2025–2 Jan 2026');
	expect(f('2026-12-01', '2026-12-01')).toBe('1 Des');
	expect(f('2026-12-01', '')).toBe('1 Des–');
	expect(f('', '')).toBe('');
});
