import { describe, expect, it } from 'vitest';
import { en } from './en';
import { id } from './id';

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
