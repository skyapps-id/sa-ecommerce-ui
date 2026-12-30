import { describe, expect, it } from 'vitest';
import { specHighlights } from './spec-icon.js';

const specs = (...names: string[]) => names.map((name) => ({ name, value: 'x' }));
const names = (list: ReturnType<typeof specHighlights>) => list.map((h) => h.spec.name);

describe('specHighlights', () => {
	it('picks what shoppers look for first, in both languages', () => {
		expect(
			names(
				specHighlights(
					specs('Merek', 'Layar', 'Prosesor', 'RAM', 'Kamera Belakang', 'Kamera Depan', 'Baterai')
				)
			)
		).toEqual(['Layar', 'RAM', 'Baterai', 'Kamera Belakang']);
		expect(names(specHighlights(specs('Power', 'Brand', 'Capacity')))).toEqual([
			'Power',
			'Capacity'
		]);
	});

	it('shows nothing for fewer than two known kinds', () => {
		expect(specHighlights(specs('Merek', 'Bahan'))).toEqual([]);
		expect(specHighlights([])).toEqual([]);
	});

	it('matches whole words only', () => {
		expect(specHighlights(specs('Program', 'Keramik', 'Diagram'))).toEqual([]);
	});
});
