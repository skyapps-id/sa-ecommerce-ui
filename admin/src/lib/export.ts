import type { ReportColumn, ReportGroup, TableReport } from '@sa-ecommerce/api';
import type { Messages } from './i18n/index';
import { reportCell } from './reports';

/** How a column is written: numbers and dates stay numbers and dates in Excel. */
export type SheetColumnType = 'text' | 'number' | 'date' | 'datetime';

export interface SheetRow {
	/** Raw values: numbers as decimals, dates as yyyy-mm-dd or RFC 3339; "" leaves the cell empty. */
	cells: string[];
	/** A total or a heading. */
	bold?: boolean;
}

/** A report as a file. */
export interface Sheet {
	/** Without the extension. */
	file: string;
	/** Lines above the table: the store, the report, its period. Only in Excel. */
	heading: string[];
	columns: { label: string; type: SheetColumnType }[];
	rows: SheetRow[];
}

export type SheetTable = Pick<Sheet, 'columns' | 'rows'>;

/** A report has more rows than a file takes. */
export class TooManyRowsError extends Error {}

/** "Penjualan per Produk" + a period -> "penjualan-per-produk_2026-12-01_2026-12-30". */
export function fileName(title: string, ...dates: string[]): string {
	const slug = title
		.normalize('NFKD')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	return [slug, ...new Set(dates)].filter(Boolean).join('_');
}

const NUMBERS: ReportColumn['type'][] = ['int', 'qty', 'money', 'percent', 'rating', 'duration'];

/** The rows of a table report, with codes in words like on its page. */
export function tableSheet(r: TableReport, m: Messages, locale: 'id' | 'en'): SheetTable {
	const kind = (c: ReportColumn): SheetColumnType =>
		NUMBERS.includes(c.type)
			? 'number'
			: c.type === 'date' || c.type === 'datetime'
				? c.type
				: 'text';
	const group = (c: ReportColumn): ReportGroup => (c.key === 'month' ? 'month' : r.group);
	const cell = (c: ReportColumn, v: string | undefined) => {
		if (!v) return '';
		// Hours, to add up and compare.
		if (c.type === 'duration') return String(Math.round(Number(v) / 6) / 10);
		return kind(c) === 'text' ? reportCell(c.type, v, m, locale, group(c)) : v;
	};
	const rows: SheetRow[] = r.rows.map((row) => ({
		cells: r.columns.map((c) => cell(c, row[c.key]))
	}));
	if (rows.length && Object.keys(r.totals).length) {
		rows.push({
			bold: true,
			cells: r.columns.map((c, i) => (i === 0 ? m.reports.total : cell(c, r.totals[c.key])))
		});
	}
	return {
		columns: r.columns.map((c) => {
			const label = m.reports.columns[c.key] ?? c.key;
			return {
				label: c.type === 'duration' ? m.reports.export.hours(label) : label,
				type: kind(c)
			};
		}),
		rows
	};
}

// Shoppers type names and reasons: a spreadsheet must not run them as a formula.
export const FORMULA = /^[=+\-@\t\r]/;

function csvCell(v: string, type: SheetColumnType): string {
	const s = type === 'text' && FORMULA.test(v) ? `'${v}` : v;
	return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** The table alone, for other programs: comma separated, UTF-8, numbers with a dot. */
export function toCsv(s: Sheet): string {
	const lines = [
		s.columns.map((c) => csvCell(c.label, 'text')),
		...s.rows.map((r) =>
			s.columns.map((c, i) => {
				const v = r.cells[i] ?? '';
				// Words in a number column, such as "Total" in the first one.
				return csvCell(v, isValue(v, c.type) ? c.type : 'text');
			})
		)
	];
	return '\uFEFF' + lines.map((l) => l.join(',') + '\r\n').join('');
}

function isValue(v: string, type: SheetColumnType): boolean {
	if (type === 'number') return /^-?\d+(\.\d+)?$/.test(v);
	if (type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(v);
	return type === 'datetime' && !Number.isNaN(Date.parse(v));
}

const DAY = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);
/** Excel counts days since 1900 and knows no time zones: the times are WIB. */
const serial = (v: string, type: 'date' | 'datetime'): number =>
	(Date.parse(v) + (type === 'datetime' ? 7 * 3_600_000 : 0) - EPOCH) / DAY;

const xml = (s: string): string =>
	s
		// Characters XML does not allow.
		// eslint-disable-next-line no-control-regex
		.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

/** 0 -> A, 27 -> AB. */
export function columnName(i: number): string {
	return i < 26
		? String.fromCharCode(65 + i)
		: columnName(Math.floor(i / 26) - 1) + columnName(i % 26);
}

/** Indexes into cellXfs of STYLES; the bold one is the next. */
const STYLE = {
	text: 0,
	title: 2,
	head: 3,
	headRight: 4,
	whole: 5,
	exact: 7,
	date: 9,
	datetime: 11
};
const STYLES = (() => {
	const xf = (fmt: number, font: number, more = '') =>
		`<xf numFmtId="${fmt}" fontId="${font}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"${more || '/'}>`;
	const head = (align: string) =>
		`<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center"/></xf>`;
	const both = (fmt: number) => xf(fmt, 0) + xf(fmt, 1);
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDEDED"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF999999"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13">${both(0)}${xf(0, 2)}${head('left')}${head('right')}${both(3)}${both(164)}${both(165)}${both(166)}</cellXfs></styleSheet>`;
})();

/** An Excel file with one sheet. */
export async function toXlsx(s: Sheet): Promise<Uint8Array<ArrayBuffer>> {
	const { strToU8, zipSync } = await import('fflate');
	const text = (ref: string, v: string, style: number) =>
		`<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
	// Cents only where a column has them.
	const numbers = s.columns.map((c, i) =>
		c.type === 'number' && s.rows.some((r) => Number(r.cells[i] || 0) % 1 !== 0)
			? STYLE.exact
			: STYLE.whole
	);
	const width = s.columns.map((c) => c.label.length);
	const lines: string[] = [];
	const row = (cells: string) => lines.push(`<row r="${lines.length + 1}">${cells}</row>`);

	s.heading.forEach((h, i) =>
		row(text(`A${lines.length + 1}`, h, i === 0 ? STYLE.title : STYLE.text))
	);
	if (s.heading.length) row(`<c r="A${lines.length + 1}" s="${STYLE.text}"/>`);
	const top = lines.length + 1;
	row(
		s.columns
			.map((c, i) =>
				text(columnName(i) + top, c.label, c.type === 'number' ? STYLE.headRight : STYLE.head)
			)
			.join('')
	);
	for (const r of s.rows) {
		const n = lines.length + 1;
		row(
			s.columns
				.map((c, i) => {
					const v = r.cells[i] ?? '';
					const ref = columnName(i) + n;
					const bold = r.bold ? 1 : 0;
					// Some readers lose the rows of a sheet that leaves empty cells out.
					if (!v) return `<c r="${ref}" s="${STYLE.text + bold}"/>`;
					if (c.type === 'text' || !isValue(v, c.type)) {
						width[i] = Math.max(width[i], v.length);
						return text(ref, v, STYLE.text + bold);
					}
					width[i] = Math.max(width[i], c.type === 'number' ? v.length * 1.3 : 16);
					const [value, style] =
						c.type === 'number' ? [Number(v), numbers[i]] : [serial(v, c.type), STYLE[c.type]];
					return `<c r="${ref}" s="${style + bold}"><v>${value}</v></c>`;
				})
				.join('')
		);
	}
	const cols = width
		.map((w, i) => {
			const size = Math.min(Math.max(Math.ceil(w) + 2, 10), 50);
			return `<col min="${i + 1}" max="${i + 1}" width="${size}" customWidth="1"/>`;
		})
		.join('');
	const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
	const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
	const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
	const pkg = 'http://schemas.openxmlformats.org/package/2006';
	const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
	const files: Record<string, string> = {
		'[Content_Types].xml': `<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
		'_rels/.rels': `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
		'xl/workbook.xml': `<workbook ${ns} xmlns:r="${rel}"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
		'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
		// The column names stay in view while scrolling.
		'xl/worksheets/sheet1.xml': `<worksheet ${ns}><sheetViews><sheetView workbookViewId="0"><pane ySplit="${top}" topLeftCell="A${top + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${lines.join('')}</sheetData></worksheet>`
	};
	const parts = Object.fromEntries(
		Object.entries(files).map(([path, body]) => [path, strToU8(head + body)])
	);
	return zipSync({ ...parts, 'xl/styles.xml': strToU8(STYLES) });
}

export type SheetFormat = 'xlsx' | 'csv';

/** Hands the file to the browser. */
export async function saveSheet(s: Sheet, format: SheetFormat): Promise<void> {
	const blob =
		format === 'csv'
			? new Blob([toCsv(s)], { type: 'text/csv;charset=utf-8' })
			: new Blob([await toXlsx(s)], {
					type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
				});
	saveBlob(blob, `${s.file}.${format}`);
}

export function saveBlob(blob: Blob, name: string): void {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
