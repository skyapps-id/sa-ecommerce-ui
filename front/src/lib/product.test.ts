import { describe, expect, it } from 'vitest';
import type { PublicProduct, PublicProductVariant } from '@sa-ecommerce/api';
import {
	choose,
	findVariant,
	initialSelection,
	isChoiceAvailable,
	metaDescription,
	optionValues,
	priceRange
} from './product';

const variant = (
	options: Record<string, string>,
	price: string,
	in_stock = true
): PublicProductVariant =>
	({ id: Object.values(options).join('-'), options, price, in_stock }) as PublicProductVariant;

// S/Hitam out of stock, M in Hitam and Putih, L only Putih.
const product = {
	option_names: ['Ukuran', 'Warna'],
	variants: [
		variant({ Ukuran: 'S', Warna: 'Hitam' }, '75000', false),
		variant({ Ukuran: 'M', Warna: 'Hitam' }, '80000'),
		variant({ Ukuran: 'M', Warna: 'Putih' }, '80000'),
		variant({ Ukuran: 'L', Warna: 'Putih' }, '85000')
	]
} as PublicProduct;

describe('optionValues', () => {
	it('keeps first-seen order without duplicates', () => {
		expect(optionValues(product, 'Ukuran')).toEqual(['S', 'M', 'L']);
		expect(optionValues(product, 'Warna')).toEqual(['Hitam', 'Putih']);
	});
});

describe('initialSelection', () => {
	it('starts on the first variant in stock', () => {
		expect(initialSelection(product)).toEqual({ Ukuran: 'M', Warna: 'Hitam' });
	});
});

describe('findVariant', () => {
	it('matches every option', () => {
		expect(findVariant(product, { Ukuran: 'L', Warna: 'Putih' })?.price).toBe('85000');
		expect(findVariant(product, { Ukuran: 'L', Warna: 'Hitam' })).toBeUndefined();
	});

	it('finds the single variant of a product without options', () => {
		const single = {
			option_names: [],
			variants: [variant({}, '50000')]
		} as unknown as PublicProduct;
		expect(findVariant(single, {})?.price).toBe('50000');
	});
});

describe('isChoiceAvailable', () => {
	it('greys out combinations that do not exist or are sold out', () => {
		const sel = { Ukuran: 'M', Warna: 'Hitam' };
		expect(isChoiceAvailable(product, sel, 'Ukuran', 'S')).toBe(false);
		expect(isChoiceAvailable(product, sel, 'Ukuran', 'L')).toBe(false);
		expect(isChoiceAvailable(product, sel, 'Warna', 'Putih')).toBe(true);
	});
});

describe('choose', () => {
	it('keeps other choices when the combination exists', () => {
		expect(choose(product, { Ukuran: 'M', Warna: 'Hitam' }, 'Warna', 'Putih')).toEqual({
			Ukuran: 'M',
			Warna: 'Putih'
		});
	});

	it('moves to a variant that has the value otherwise', () => {
		expect(choose(product, { Ukuran: 'M', Warna: 'Hitam' }, 'Ukuran', 'L')).toEqual({
			Ukuran: 'L',
			Warna: 'Putih'
		});
	});
});

describe('priceRange', () => {
	it('spans all variants', () => {
		expect(priceRange(product)).toEqual({ min: '75000', max: '85000' });
	});
});

describe('metaDescription', () => {
	it('flattens whitespace and cuts at 160 characters', () => {
		expect(metaDescription('Kaos\n\n  katun', 'x')).toBe('Kaos katun');
		expect(metaDescription('', 'fallback')).toBe('fallback');
		const long = metaDescription('a '.repeat(200), 'x');
		expect(long.length).toBeLessThanOrEqual(160);
		expect(long.endsWith('…')).toBe(true);
	});
});
