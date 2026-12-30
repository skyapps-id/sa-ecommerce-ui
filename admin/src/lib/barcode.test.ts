import { describe, expect, it } from 'vitest';
import { barcodePath, code128 } from './barcode';

describe('code128', () => {
	it('adds the start, check digit and stop', () => {
		// 104 + 48·1 + 42·2 + 42·3 + 17·4 + 18·5 + 19·6 + 35·7 = 879, and 879 mod 103 = 55.
		expect(code128('PJJ123C')).toEqual([104, 48, 42, 42, 17, 18, 19, 35, 55, 106]);
	});
	it('refuses what set B cannot say', () => {
		expect(() => code128('')).toThrow();
		expect(() => code128('é')).toThrow();
	});
	it('is eleven modules per symbol and thirteen for the stop', () => {
		expect(barcodePath('AB').width).toBe(4 * 11 + 13);
	});
});
