import { describe, expect, it } from 'vitest';
import type { Category } from '@sa-ecommerce/api';
import { categoryOptions } from './categories';

const cat = (id: string, name: string, parent_id: string | null = null) =>
	({ id, name, parent_id, is_active: true }) as Category;

describe('categoryOptions', () => {
	it('labels nested categories with their path, sorted', () => {
		const out = categoryOptions([
			cat('k', 'Kaos', 'f'),
			cat('f', 'Fashion'),
			cat('e', 'Elektronik')
		]);
		expect(out.map((o) => o.label)).toEqual(['Elektronik', 'Fashion', 'Fashion › Kaos']);
	});

	it('survives a parent cycle', () => {
		const out = categoryOptions([cat('a', 'A', 'b'), cat('b', 'B', 'a')]);
		expect(out.map((o) => o.label)).toEqual(['A › B', 'B › A']);
	});
});
