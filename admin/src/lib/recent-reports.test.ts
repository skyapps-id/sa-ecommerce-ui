import { describe, expect, it } from 'vitest';
import { parseRecent, withRecent } from './recent-reports';

describe('recent reports', () => {
	it.each([
		[null, []],
		['not json', []],
		['{}', []],
		['["/reports/stock",1]', ['/reports/stock']]
	])('%s gives %j', (stored, want) => {
		expect(parseRecent(stored)).toEqual(want);
	});

	it('puts the latest first, once, and keeps six', () => {
		expect(withRecent(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
		expect(withRecent(['1', '2', '3', '4', '5', '6'], '7')).toEqual(['7', '1', '2', '3', '4', '5']);
	});
});
