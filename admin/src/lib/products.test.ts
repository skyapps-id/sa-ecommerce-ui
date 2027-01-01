import { describe, expect, it } from 'vitest';
import type { Product } from '@sa-ecommerce/api';
import {
	combinations,
	emptyForm,
	fieldText,
	formFromProduct,
	optionKey,
	parseValues,
	soldOn,
	suggestSku,
	syncVariants,
	toProductInput,
	type SoldOn,
	type VariantRow
} from './products';
import { messages } from './i18n/index';

const idFields = messages('id').fields;
const enFields = messages('en').fields;

const row = (options: Record<string, string>, extra: Partial<VariantRow> = {}): VariantRow => ({
	options,
	sku: 'X',
	barcode: '',
	price: '75000',
	compareAtPrice: '',
	weightGram: '200',
	initialStock: '0',
	initialCost: '',
	unitId: '',
	units: [],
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
		const out = syncVariants([{ name: 'Ukuran', nameEn: '', values: 'S, M' }], rows, 'K');

		expect(out).toHaveLength(2);
		expect(out[0]).toMatchObject({ id: 'v1', sku: 'K-S', price: '70000' });
		expect(out[1]).toMatchObject({ sku: 'K-M', price: '70000', weightGram: '200' });
		expect(out[1].id).toBeUndefined();
	});

	it('drops combinations whose value was removed', () => {
		const rows = [row({ Ukuran: 'S' }), row({ Ukuran: 'M' })];
		expect(syncVariants([{ name: 'Ukuran', nameEn: '', values: 'M' }], rows, 'K')).toHaveLength(1);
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
			{ name: 'Ukuran', nameEn: '', values: 'S, M' },
			{ name: ' ', nameEn: '', values: 'x' }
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

	it('sends stock settings, units and the opening cost of new variants', () => {
		const f = emptyForm();
		f.costMethod = 'fifo';
		f.minStock = ' 2,5 ';
		f.variants = [
			row({}, { id: 'v1', initialCost: '9000', unitId: 'pcs' }),
			row(
				{},
				{
					initialCost: '12.500',
					units: [
						{ unitId: 'dus', factor: '12' },
						{ unitId: '', factor: '' }
					]
				}
			)
		];
		const input = toProductInput(f);
		expect(input).toMatchObject({
			cost_method: 'fifo',
			is_lot_tracked: false,
			min_stock_qty: '2.5'
		});
		expect(input.variants[0]).toMatchObject({ unit_id: 'pcs', initial_cost: undefined, units: [] });
		expect(input.variants[1]).toMatchObject({
			unit_id: undefined,
			initial_cost: '12500',
			units: [{ unit_id: 'dus', factor: '12' }]
		});
		f.minStock = '';
		expect(toProductInput(f).min_stock_qty).toBeNull();
	});

	it('always sends the English translation, with option names only when given', () => {
		const f = emptyForm();
		f.options = [{ name: 'Ukuran', nameEn: ' Size ', values: 'S' }];
		f.en = { name: ' Plain Tee ', slug: '', description: 'Soft.' };
		expect(toProductInput(f).translations).toEqual({
			en: { name: 'Plain Tee', slug: '', description: 'Soft.', option_names: ['Size'] }
		});

		f.options[0].nameEn = '';
		f.en = { name: '', slug: '', description: '' };
		expect(toProductInput(f).translations?.en?.option_names).toEqual([]);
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
			translations: { en: { name: 'Tee', slug: 'tee', description: '', option_names: ['Size'] } },
			images: [],
			shop_links: { shopee: 'https://shopee.co.id/a' },
			shop_only: false,
			specs: [
				{
					name: 'Bahan',
					value: 'Katun',
					is_highlight: true,
					translations: { en: { name: 'Material', value: '' } }
				}
			],
			cost_method: 'fifo',
			is_lot_tracked: true,
			min_stock_qty: '10',
			has_movements: true,
			variants: [
				{
					id: 'a',
					options: { Ukuran: 'S' },
					sku: 'K-S',
					price: '1',
					compare_at_price: null,
					unit_id: 'pcs',
					units: [{ unit_id: 'dus', factor: '12' }]
				},
				{
					id: 'b',
					options: { Ukuran: 'M' },
					sku: 'K-M',
					price: '2',
					compare_at_price: '3',
					unit_id: 'pcs',
					units: []
				}
			]
		} as unknown as Product;

		const f = formFromProduct(product);

		expect(f.options).toEqual([{ name: 'Ukuran', nameEn: 'Size', values: 'S, M' }]);
		expect(f.en).toEqual({ name: 'Tee', slug: 'tee', description: '' });
		expect(f.variants[1]).toMatchObject({ id: 'b', price: '2', compareAtPrice: '3' });
		expect(f.variants[0].units).toEqual([{ unitId: 'dus', factor: '12' }]);
		expect(f.specs).toEqual([
			{
				name: 'Bahan',
				value: 'Katun',
				nameEn: 'Material',
				valueEn: '',
				highlight: true,
				suggested: false
			}
		]);
		expect(f).toMatchObject({
			costMethod: 'fifo',
			lotTracked: true,
			minStock: '10',
			hasMovements: true
		});
	});
});

describe('fieldText', () => {
	it('picks text by the field at the end of the server path', () => {
		const text = (key: string, reason: string) => fieldText(key, reason, idFields);
		expect(text('variants[2].price', 'must be between 1 and 1000000000000')).toBe(
			'Isi harga rupiah tanpa sen, minimal Rp 1.'
		);
		expect(text('option_names[1]', 'duplicate option')).toMatch(/Nama opsi/);
		expect(text('variants[0].sku', 'taken')).toBe('SKU sudah dipakai varian lain.');
		expect(text('slug', 'taken')).toBe('Sudah dipakai produk lain.');
		expect(text('unknown', 'x')).toBe('Belum benar.');
	});

	it('handles translation paths and English', () => {
		expect(fieldText('translations.en.name', 'required', idFields)).toBe(idFields.name);
		expect(fieldText('translations.en.slug', 'taken', enFields)).toBe(
			'Already used by another product.'
		);
		expect(fieldText('translations.en.option_names[0]', 'x', enFields)).toBe(enFields.option_names);
	});
});

describe('barcode', () => {
	it('is trimmed for the server and reports a conflict', () => {
		const f = { ...emptyForm(), variants: [row({}, { barcode: ' 8991234567890 ' })] };
		expect(toProductInput(f).variants[0].barcode).toBe('8991234567890');
		expect(fieldText('variants[0].barcode', 'taken', idFields)).toBe(idFields.barcodeTaken);
	});
});

describe('where a product is sold', () => {
	const link = { shopee: 'https://shopee.co.id/a' };

	it('reads the choice from the saved product', () => {
		expect(soldOn(false, false)).toBe('website');
		expect(soldOn(false, true)).toBe('both');
		expect(soldOn(true, true)).toBe('shops');
	});

	it('sends the links only when it is sold there', () => {
		const sent = (on: SoldOn) => {
			const { shop_links, shop_only } = toProductInput({
				...emptyForm(),
				soldOn: on,
				shopLinks: link
			});
			return { shop_links, shop_only };
		};
		expect(sent('website')).toEqual({ shop_links: {}, shop_only: false });
		expect(sent('both')).toEqual({ shop_links: link, shop_only: false });
		expect(sent('shops')).toEqual({ shop_links: link, shop_only: true });
	});
});
