import { expect, it } from 'vitest';
import { specIcon } from './spec-icon.js';

it('specIcon goes by whole words, in both languages', () => {
	expect(specIcon('Kamera Belakang')).toBe(specIcon('Rear Camera'));
	expect(specIcon('Baterai')).toBe(specIcon('battery'));
	expect(specIcon('RAM')).not.toBe(specIcon('Baterai'));
	// "Program" holds "ram", but is not one: it gets the general icon.
	expect(specIcon('Program')).toBe(specIcon('Merek'));
});
