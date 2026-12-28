import { describe, expect, it } from 'vitest';
import type { Product } from '@sa-ecommerce/api';
import {
	combinations,
	emptyForm,
	fieldText,
	formFromProduct,
	optionKey,
	parseValues,
	suggestSku,
	syncVariants,
	toProductInput,
	type VariantRow
} from './products';

const row = (options: Record<string, string>, extra: Partial<VariantRow> = {}): VariantRow => ({
	options,
	sku: 'X',
	price: '75000',
	compareAtPrice: '',
	weightGram: '200',
	initialStock: '0',
	isActive: true,
	...extra
});

describe('parseValues', () => {
	it('trims and drops empty and duplicate values', () => {
		expect(parseValues(' S, M,, s ,L ')).toEqual(['S', 'M', 'L']);
	});
});

describe('combinations', () => {
	it('crosses every option', () => {
		const out = combinations([
			{ name: 'Ukuran', values: ['S', 'M'] },
			{ name: 'Warna', values: ['Hitam', 'Putih'] }
		]);
		expect(out).toHaveLength(4);
		expect(out[1]).toEqual({ Ukuran: 'S', Warna: 'Putih' });
	});

	it('gives one empty combination without options', () => {
		expect(combinations([])).toEqual([{}]);
	});
});

describe('optionKey', () => {
	it('ignores key order and value case', () => {
		expect(optionKey({ A: 'x', B: 'Y' })).toBe(optionKey({ B: 'y', A: 'X' }));
	});
});

describe('suggestSku', () => {
	it('joins base and values in option order', () => {
		expect(
			suggestSku('Kaos polos', { Warna: 'Hitam Pekat', Ukuran: 'M' }, ['Ukuran', 'Warna'])
		).toBe('KAOS-POLOS-M-HITAM-PEKAT');
	});
});

describe('syncVariants', () => {
	it('keeps typed rows and their ids, adds new combinations from the first row', () => {
		const rows = [row({ Ukuran: 'S' }, { id: 'v1', price: '70000', sku: 'K-S' })];
		const out = syncVariants([{ name: 'Ukuran', values: 'S, M' }], rows, 'K');

		expect(out).toHaveLength(2);
		expect(out[0]).toMatchObject({ id: 'v1', sku: 'K-S', price: '70000' });
		expect(out[1]).toMatchObject({ sku: 'K-M', price: '70000', weightGram: '200' });
		expect(out[1].id).toBeUndefined();
	});

	it('drops combinations whose value was removed', () => {
		const rows = [row({ Ukuran: 'S' }), row({ Ukuran: 'M' })];
		expect(syncVariants([{ name: 'Ukuran', values: 'M' }], rows, 'K')).toHaveLength(1);
	});

	it('keeps the single row when options are cleared', () => {
		const out = syncVariants([], [row({ Ukuran: 'S' }, { id: 'v1' })], 'K');
		expect(out).toEqual([expect.objectContaining({ id: 'v1', options: {} })]);
	});
});

describe('toProductInput', () => {
	it('converts typed numbers and sends initial stock for new variants only', () => {
		const f = emptyForm();
		f.name = ' Kaos ';
		f.categoryId = 'c1';
		f.options = [
			{ name: 'Ukuran', values: 'S, M' },
			{ name: ' ', values: 'x' }
		];
		f.variants = [
			row({ Ukuran: 'S' }, { id: 'v1', price: '75.000', initialStock: '9' }),
			row({ Ukuran: 'M' }, { compareAtPrice: '100000', initialStock: '5' })
		];

		const input = toProductInput(f);

		expect(input.name).toBe('Kaos');
		expect(input.slug).toBeUndefined();
		expect(input.option_names).toEqual(['Ukuran']);
		expect(input.variants[0]).toMatchObject({ id: 'v1', price: '75000', initial_stock: 0 });
		expect(input.variants[0].compare_at_price).toBeNull();
		expect(input.variants[1]).toMatchObject({ compare_at_price: '100000', initial_stock: 5 });
	});
});

describe('formFromProduct', () => {
	it('rebuilds option values from the variants', () => {
		const product = {
			category_id: 'c1',
			name: 'Kaos',
			slug: 'kaos',
			description: '',
			status: 'active',
			option_names: ['Ukuran'],
			images: [],
			variants: [
				{ id: 'a', options: { Ukuran: 'S' }, sku: 'K-S', price: '1', compare_at_price: null },
				{ id: 'b', options: { Ukuran: 'M' }, sku: 'K-M', price: '2', compare_at_price: '3' }
			]
		} as unknown as Product;

		const f = formFromProduct(product);

		expect(f.options).toEqual([{ name: 'Ukuran', values: 'S, M' }]);
		expect(f.variants[1]).toMatchObject({ id: 'b', price: '2', compareAtPrice: '3' });
	});
});

describe('fieldText', () => {
	it('picks text by the field at the end of the server path', () => {
		expect(fieldText('variants[2].price', 'must be between 1 and 1000000000000')).toBe(
			'Isi harga rupiah tanpa sen, minimal Rp 1.'
		);
		expect(fieldText('option_names[1]', 'duplicate option')).toMatch(/Nama opsi/);
		expect(fieldText('variants[0].sku', 'taken')).toBe('SKU sudah dipakai varian lain.');
		expect(fieldText('slug', 'taken')).toBe('Sudah dipakai produk lain.');
		expect(fieldText('unknown', 'x')).toBe('Belum benar.');
	});
});
