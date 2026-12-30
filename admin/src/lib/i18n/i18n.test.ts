import { describe, expect, it } from 'vitest';
import { en } from './en';
import { id } from './id';
import { initialLocale } from './index';

describe('admin messages', () => {
	it('has every key in both languages', () => {
		const keys = (o: object): string[] =>
			Object.entries(o).flatMap(([k, v]) =>
				typeof v === 'object' ? keys(v).map((s) => `${k}.${s}`) : [k]
			);
		// Field names in the audit log fall back to the server's own, which are English.
		const needed = (o: object) => keys(o).filter((k) => !k.startsWith('audit.fields.'));
		expect(needed(en)).toEqual(needed(id));
	});
});

describe('initialLocale', () => {
	it('prefers the saved choice, then an English browser, then Indonesian', () => {
		expect(initialLocale('en', 'id-ID')).toBe('en');
		expect(initialLocale(null, 'en-US')).toBe('en');
		expect(initialLocale(null, 'id-ID')).toBe('id');
		expect(initialLocale('fr', 'fr-FR')).toBe('id');
		expect(initialLocale(null, undefined)).toBe('id');
	});
});
