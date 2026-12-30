import { describe, expect, it } from 'vitest';
import type { Category, CategorySpec } from '@sa-ecommerce/api';
import {
	categorySpecs,
	emptySpec,
	highlightsFull,
	moveSpec,
	productSpecInput,
	specErrorKey,
	suggestSpecs,
	type SpecRow
} from './specs';

const spec = (name: string, en = '', is_highlight = false): CategorySpec => ({
	name,
	is_highlight,
	translations: { en: { name: en } }
});
const row = (name: string, value = '', extra: Partial<SpecRow> = {}): SpecRow => ({
	...emptySpec(),
	name,
	value,
	...extra
});
const cat = (id: string, parent_id: string | null, specs: CategorySpec[]) =>
	({ id, parent_id, specs }) as Category;

describe('categorySpecs', () => {
	it('uses the nearest parent that has rows', () => {
		const list = [
			cat('e', null, [spec('Garansi')]),
			cat('h', 'e', []),
			cat('l', 'e', [spec('RAM')])
		];
		expect(categorySpecs(list, 'h')).toEqual([spec('Garansi')]);
		expect(categorySpecs(list, 'l')).toEqual([spec('RAM')]);
		expect(categorySpecs(list, '')).toEqual([]);
	});

	it('survives a parent cycle', () => {
		expect(categorySpecs([cat('a', 'b', []), cat('b', 'a', [])], 'a')).toEqual([]);
	});
});

describe('suggestSpecs', () => {
	it('keeps typed rows, adds missing ones and drops empty ones of the previous category', () => {
		const out = suggestSpecs(
			[row('ram', '8 GB'), row('Bahan', '', { suggested: true }), row('Warna')],
			[spec('RAM'), spec('Baterai', 'Battery')]
		);
		expect(out.map((r) => [r.name, r.value, r.nameEn, r.suggested])).toEqual([
			['ram', '8 GB', '', false],
			['Warna', '', '', false],
			['Baterai', '', 'Battery', true]
		]);
	});
});

it('suggestSpecs takes over highlights while there is room', () => {
	const typed = ['A', 'B', 'C'].map((n) => row(n, 'x', { highlight: true }));
	const out = suggestSpecs(typed, [spec('D'), spec('E', '', true), spec('F', '', true)]);
	expect(out.filter((r) => r.highlight).map((r) => r.name)).toEqual(['A', 'B', 'C', 'E']);
	expect(highlightsFull(out)).toBe(true);
	expect(highlightsFull(typed)).toBe(false);
});

describe('saving', () => {
	const rows = [
		row('RAM'),
		row(' Baterai ', ' 5000 mAh ', { nameEn: 'Battery', highlight: true }),
		row('', '4G')
	];

	it('sends only rows with a value', () => {
		expect(productSpecInput(rows)).toEqual([
			{
				name: 'Baterai',
				value: '5000 mAh',
				is_highlight: true,
				translations: { en: { name: 'Battery', value: '' } }
			},
			{ name: '', value: '4G', is_highlight: false, translations: { en: { name: '', value: '' } } }
		]);
	});

	it('points a server error at the row in the form', () => {
		expect(specErrorKey('specs[1].name', rows, 'product')).toBe('specs[2].name');
		expect(specErrorKey('variants[1].sku', rows, 'product')).toBe('variants[1].sku');
	});
});

it('moveSpec swaps neighbours', () => {
	expect(moveSpec([row('A'), row('B')], 1, -1).map((r) => r.name)).toEqual(['B', 'A']);
});
