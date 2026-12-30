import { describe, expect, it } from 'vitest';
import { ratingText } from './review';

describe('ratingText', () => {
	it.each([
		[4.8, 'id', '4,8'],
		[5, 'id', '5,0'],
		[4.8, 'en', '4.8']
	] as const)('%s in %s is %s', (n, locale, want) => {
		expect(ratingText(n, locale)).toBe(want);
	});
});
