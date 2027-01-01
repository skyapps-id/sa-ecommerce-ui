import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { TableReport } from '@sa-ecommerce/api';
import { columnName, fileName, tableSheet, toCsv, toXlsx, type Sheet } from './export';
import { id } from './i18n/id';

const report: TableReport = {
	branched: true,
	channeled: true,
	code: 'delivery-speed',
	period: { from: '2026-12-01', to: '2026-12-30' },
	snapshot: false,
	as_of: false,
	grouped: false,
	group: 'day',
	columns: [
		{ key: 'customer', type: 'text' },
		{ key: 'status', type: 'status' },
		{ key: 'paid_at', type: 'datetime' },
		{ key: 'to_pack', type: 'duration' },
		{ key: 'total', type: 'money' }
	],
	rows: [
		{
			customer: '=HYPERLINK("x")',
			status: 'SHIPPED',
			paid_at: '2026-12-01T17:30:00Z',
			to_pack: '90',
			total: '1500.00'
		},
		{ customer: 'Ani & <Budi>', status: '', paid_at: '', to_pack: '', total: '-500.00' }
	],
	totals: { total: '1000.00' },
	pagination: { page: 1, limit: 50000, has_more: false }
};
const sheet = (): Sheet => ({
	file: 'x',
	heading: ['Kecepatan', 'Toko', '1 Des 2026'],
	...tableSheet(report, id, 'id')
});

async function parts() {
	const files = unzipSync(await toXlsx(sheet()));
	return Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strFromU8(v)]));
}

describe('report files', () => {
	it('names the file after the report and its days', () => {
		expect(fileName('Pelanggan Baru & Belanja Lagi', '2026-12-01', '2026-12-30')).toBe(
			'pelanggan-baru-belanja-lagi_2026-12-01_2026-12-30'
		);
		expect(fileName('Nilai Stok', '2026-12-30', '2026-12-30')).toBe('nilai-stok_2026-12-30');
	});

	it('writes words for codes, hours for durations, and a total', () => {
		const s = sheet();
		expect(s.columns[3]).toEqual({ label: 'Bayar → dikemas (jam)', type: 'number' });
		expect(s.rows[0].cells).toEqual([
			'=HYPERLINK("x")',
			'Dikirim',
			'2026-12-01T17:30:00Z',
			'1.5',
			'1500.00'
		]);
		expect(s.rows[2]).toEqual({ bold: true, cells: ['Total', '', '', '', '1000.00'] });
	});

	it('writes a CSV that runs no formula', () => {
		const lines = toCsv(sheet()).split('\r\n');
		expect(lines[0].charCodeAt(0)).toBe(0xfeff);
		expect(lines[1]).toBe(`"'=HYPERLINK(""x"")",Dikirim,2026-12-01T17:30:00Z,1.5,1500.00`);
		expect(lines[2]).toBe('Ani & <Budi>,,,,-500.00');
	});

	it('writes an Excel file with real numbers and WIB times', async () => {
		const p = await parts();
		const xml = p['xl/worksheets/sheet1.xml'];
		expect(Object.keys(p)).toContain('[Content_Types].xml');
		expect(xml).toContain('<v>1500</v>');
		expect(xml).toContain('<v>-500</v>');
		// 2 December 2026, 00:30 WIB.
		const time = Number(/<c r="C6"[^>]*><v>([\d.]+)<\/v>/.exec(xml)?.[1]);
		expect(time).toBeCloseTo(46358 + 0.5 / 24, 6);
		expect(xml).toContain('Ani &amp; &lt;Budi&gt;');
		// Text, so never a formula.
		expect(xml).not.toContain('<f>');
		expect(xml).toMatch(/<row r="8"><c r="A8" s="1"/);
		expect(xml).toContain('ySplit="5"');
	});

	it('counts columns like Excel', () => {
		expect([0, 25, 26, 27, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']);
	});
});
