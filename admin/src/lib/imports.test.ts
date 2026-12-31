import { describe, expect, it } from 'vitest';
import { ApiError } from '@sa-ecommerce/api';
import { en } from './i18n/en';
import { id } from './i18n/id';
import { fileProblem, listSeparator, rowProblem, rowValues, templateCsv } from './imports';

describe('imports', () => {
	it('separates cells the way the spreadsheet of that language does', () => {
		expect(listSeparator('id-ID')).toBe(';');
		expect(listSeparator('en-US')).toBe(',');
	});

	it('writes a template that keeps numbers and runs no formula', () => {
		const csv = templateCsv(
			{
				columns: [
					{ name: 'sku', required: true },
					{ name: 'qty', required: true }
				],
				rows: [
					['-A1', '-2'],
					['=1+1', '1,5'],
					['say "hi"', '']
				]
			},
			';'
		);
		expect(csv).toBe(`\uFEFFsku;qty\r\n'-A1;-2\r\n'=1+1;"1,5"\r\n"say ""hi""";\r\n`);
	});

	it('says why a file was refused', () => {
		const e = (details: Record<string, string>) => new ApiError(400, 'IMPORT_INVALID', '', details);
		expect(fileProblem(e({ reason: 'missing_column', column: 'sku' }), id.imports)).toContain(
			'tidak ada: sku'
		);
		expect(fileProblem(e({ reason: 'quote', line: '7' }), en.imports)).toContain('line 7');
		expect(fileProblem(new ApiError(500, 'INTERNAL_ERROR', ''), id.imports)).toBe('');
		expect(fileProblem(new Error('x'), id.imports)).toBe('');
	});

	it('says what is wrong with a line', () => {
		const p = (column: string, reason: string) => rowProblem({ column, reason }, id.imports);
		expect(p('price', 'number')).toBe('Harga (price): harus berupa angka');
		expect(p('sku', 'required')).toBe('sku: wajib diisi');
		expect(p('status', 'invalid')).toBe('status: isi draft, active, atau archived');
		expect(p('', 'same_product')).toBe('Baris lain dari produk ini bermasalah.');
		expect(p('name', 'brand_new_reason')).toBe('Nama (name): isinya tidak sesuai');
	});

	it('puts the values in words', () => {
		const values = { reason: 'loss', qty: '-2', unit: 'pcs', unit_cost: '1500' };
		expect(rowValues({ values, column: '' }, true, id, 'id').map((x) => x.value)).toEqual([
			'−2 pcs',
			'Hilang',
			expect.stringMatching(/Rp\s1\.500/)
		]);
	});

	it('leaves out the cell that could not be read', () => {
		const r = { values: { phone: '0812', payment_term_days: '0' }, column: 'payment_term_days' };
		expect(rowValues(r, false, en, 'en').map((x) => x.key)).toEqual(['phone']);
	});

	it('has the same texts in both languages', () => {
		for (const k of ['reasons', 'file', 'expects', 'fields'] as const) {
			expect(Object.keys(en.imports[k])).toEqual(Object.keys(id.imports[k]));
		}
	});
});
