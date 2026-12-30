import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deriveSurface, deriveTheme } from '@sa-ecommerce/api';
import { letterIcon, themeCss } from './theme';

// Vitest empties imported CSS, so read the file.
const layoutCss = readFileSync('src/routes/layout.css', 'utf8');

describe('themeCss', () => {
	it('equals layout.css for the built-in colour', () => {
		const pairs = [...themeCss(deriveTheme('')).matchAll(/(--[a-z-]+:)(#[0-9a-f]{6})/g)];
		expect(pairs).toHaveLength(12);
		for (const [, name, value] of pairs) expect(layoutCss).toContain(`${name} ${value};`);
	});

	it('gives promo tickets the header colour', () => {
		const theme = deriveTheme('#18181b');
		expect(themeCss(theme)).toContain(`--ticket:${theme.primary}`);
		expect(themeCss(theme, deriveSurface('#b0153a', theme))).toContain('--ticket:#b0153a');
	});
});

describe('letterIcon', () => {
	it('draws the first letter, never markup from the name', () => {
		const svg = decodeURIComponent(letterIcon('<"&ucil', deriveTheme('#be123c')));
		expect(svg).toContain('>U</text>');
		expect(svg).toContain('fill="#be123c"');
	});
});
