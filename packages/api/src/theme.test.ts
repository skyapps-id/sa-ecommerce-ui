import { describe, expect, it } from 'vitest';
import { contrast, DEFAULT_THEME_COLOR, deriveTheme, parseColor } from './theme';

describe('parseColor', () => {
	it('takes six hex digits and nothing else', () => {
		expect(parseColor(' BE123C')).toBe('#be123c');
		for (const bad of ['', null, '#fff', 'red', '#12345g', '#be123c;}body{'])
			expect(parseColor(bad)).toBeNull();
	});
});

describe('deriveTheme', () => {
	it('keeps the built-in palette without a pick', () => {
		expect(deriveTheme('')).toBe(deriveTheme(DEFAULT_THEME_COLOR));
		expect(deriveTheme('nonsense').primary).toBe(DEFAULT_THEME_COLOR);
	});

	it('leaves a readable colour as it was picked', () => {
		expect(deriveTheme('#be123c')).toMatchObject({
			primary: '#be123c',
			primaryForeground: '#ffffff'
		});
	});

	it('gives bright colours dark text instead of changing them', () => {
		expect(deriveTheme('#facc15')).toMatchObject({
			primary: '#facc15',
			primaryForeground: '#0f172a'
		});
	});

	// A grid over the whole colour cube, black and white included.
	it('is readable for any colour', () => {
		const steps = ['00', '33', '66', '99', 'cc', 'ff'];
		const bad: string[] = [];
		for (const r of steps)
			for (const g of steps)
				for (const b of steps) {
					const t = deriveTheme(`#${r}${g}${b}`);
					const pairs: [string, string, number][] = [
						[t.primaryForeground, t.primary, 4.5],
						[t.primaryForeground, t.primaryHover, 4.5],
						[t.primaryStrong, '#ffffff', 4.5],
						[t.primaryStrong, t.tint, 4.5],
						['#ffffff', t.primaryDeep, 4.5],
						['#ffffff', t.tintForeground, 4.5],
						[t.tintForeground, t.tint, 7],
						[t.primary, '#ffffff', 1.5]
					];
					pairs.forEach(([x, y, min], i) => {
						if (contrast(x, y) < min) bad.push(`#${r}${g}${b} pair ${i}: ${contrast(x, y)}`);
					});
				}
		expect(bad).toEqual([]);
	});
});
