import { describe, expect, it } from 'vitest';
import { compactNumber, labelEvery, niceMax, percentChange, ticks } from './dashboard';

describe('dashboard helpers', () => {
	it('compares periods in whole percent', () => {
		expect(percentChange('150000', '100000')).toBe(50);
		expect(percentChange('50000', '100000')).toBe(-50);
		expect(percentChange('100000', '0')).toBeNull();
		expect(percentChange('0', '30000')).toBe(-100);
	});

	it('rounds the axis top up', () => {
		expect(niceMax(652000)).toBe(800000);
		expect(niceMax(100000)).toBe(100000);
		expect(niceMax(0)).toBe(4000);
		expect(ticks(800000)).toEqual([0, 200000, 400000, 600000, 800000]);
	});

	it('writes compact ticks per language', () => {
		expect(compactNumber(1_400_000, 'en')).toBe('1.4M');
		expect(compactNumber(500_000, 'id')).toMatch(/^500\s?rb$/);
	});

	it('spaces day labels', () => {
		expect(labelEvery(7, 700)).toBe(1);
		expect(labelEvery(30, 600)).toBe(3);
		expect(labelEvery(90, 600)).toBe(9);
	});
});
