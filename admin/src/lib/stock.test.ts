import { describe, expect, it } from 'vitest';
import { signed, stockLevel, stockName } from './stock';

describe('stock helpers', () => {
	it('signs changes with a real minus', () => {
		expect(signed(5)).toBe('+5');
		expect(signed(-3)).toBe('−3');
		expect(signed(0)).toBe('0');
	});

	it('names a variant after its product', () => {
		expect(stockName('Kemeja Flanel', 'M')).toBe('Kemeja Flanel · M');
		expect(stockName('Blender', '')).toBe('Blender');
	});

	it('places a level against the low threshold', () => {
		expect(stockLevel(0, 5)).toBe('out');
		expect(stockLevel(-1, 5)).toBe('out');
		expect(stockLevel(1, 5)).toBe('low');
		expect(stockLevel(5, 5)).toBe('low');
		expect(stockLevel(6, 5)).toBe('ok');
	});
});
