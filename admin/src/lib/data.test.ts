import { describe, expect, it } from 'vitest';
import type { PurgeCount } from '@sa-ecommerce/api';
import { formatBytes, purged } from './data';

describe('formatBytes', () => {
	it.each([
		[0, '0 KB'],
		[300_000, '293 KB'],
		[1_023_000, '999 KB'],
		[1_024_000, '1 MB'],
		[13_002_342, '12,4 MB'],
		[5_368_709_120, '5 GB']
	])('%d is %s', (bytes, want) => {
		expect(formatBytes(bytes, 'id')).toBe(want);
	});
});

it('lists master data only when everything goes', () => {
	const counts: PurgeCount[] = [
		{ key: 'orders', rows: 12 },
		{ key: 'reviews', rows: 0 },
		{ key: 'products', rows: 5 }
	];
	expect(purged(counts, 'transactions').map((c) => c.key)).toEqual(['orders']);
	expect(purged(counts, 'all').map((c) => c.key)).toEqual(['orders', 'products']);
});
