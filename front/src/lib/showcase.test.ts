import type { PublicCategory, PublicProductSummary } from '@sa-ecommerce/api';
import { describe, expect, it } from 'vitest';
import { buildShelves, categoryPhoto, newestBesides } from './showcase';

const category = (id: string) => ({ id, name: id, slug: id }) as PublicCategory;
const product = (id: string, over: Partial<PublicProductSummary> = {}) =>
	({ id, image_url: `/${id}.webp`, in_stock: true, ...over }) as PublicProductSummary;
const many = (n: number) => Array.from({ length: n }, (_, i) => product(`p${i}`));

describe('buildShelves', () => {
	it('skips categories that cannot fill a row', () => {
		const groups = [
			{ category: category('few'), products: many(3) },
			{
				category: category('gaps'),
				products: [...many(3), product('x', { image_url: '' }), product('y', { in_stock: false })]
			},
			{ category: category('full'), products: many(4) }
		];
		expect(buildShelves(groups).map((s) => s.category.id)).toEqual(['full']);
	});

	it('uses a photo that is not on the shelf when there is one', () => {
		const cover = (n: number) =>
			buildShelves([{ category: category('a'), products: many(n) }])[0].cover;
		expect(cover(5)).toBe('/p4.webp');
		expect(cover(4)).toBe('/p0.webp');
	});

	it('stops at three shelves', () => {
		const groups = ['a', 'b', 'c', 'd'].map((id) => ({
			category: category(id),
			products: many(4)
		}));
		expect(buildShelves(groups)).toHaveLength(3);
	});
});

describe('newestBesides', () => {
	it('leaves out what the shelves show and keeps ten', () => {
		const shelves = buildShelves([{ category: category('a'), products: many(4) }]);
		const ids = newestBesides(many(20), shelves).map((p) => p.id);
		expect(ids).toHaveLength(10);
		expect(ids[0]).toBe('p4');
	});
});

describe('categoryPhoto', () => {
	it('is the first photo, or empty', () => {
		expect(categoryPhoto([product('a', { image_url: '' }), product('b')])).toBe('/b.webp');
		expect(categoryPhoto([])).toBe('');
	});
});
