import { ApiError, type ImportRow, type ImportTemplate } from '@sa-ecommerce/api';
import type { Messages } from './i18n/index';
import type { importsId } from './i18n/imports.id';
import { FORMULA } from './export';
import { formatCost, formatDate, formatQty, formatSigned } from './stock';

// Importing CSV files (server RFC 0024): the server reads the file and says
// what each line does; this puts it in words.

type Texts = typeof importsId;

/** The server refuses more. */
export const MAX_IMPORT_BYTES = 2 << 20;

/** Excel splits a CSV file at ";" where numbers have a decimal comma. */
export function listSeparator(language: string): ',' | ';' {
	return new Intl.NumberFormat(language).format(1.5).includes(',') ? ';' : ',';
}

const NUMBER = /^-?\d+([.,]\d+)?$/;

/** The file to fill in, which the server reads back as it was. */
export function templateCsv(t: ImportTemplate, separator: ',' | ';'): string {
	const cell = (v: string) => {
		const s = FORMULA.test(v) && !NUMBER.test(v) ? `'${v}` : v;
		return /[",;\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
	};
	return (
		'\uFEFF' +
		[t.columns.map((c) => c.name), ...t.rows]
			.map((r) => r.map(cell).join(separator) + '\r\n')
			.join('')
	);
}

/** Why the file as a whole was refused; "" when it was something else. */
export function fileProblem(e: unknown, m: Texts): string {
	if (!(e instanceof ApiError) || e.code !== 'IMPORT_INVALID') return '';
	const text = m.file[e.details?.reason ?? ''] ?? '';
	return text.replace(/\{(\w+)\}/g, (_, k: string) => e.details?.[k] ?? '');
}

/** "Harga (price) harus berupa angka". */
export function rowProblem(r: Pick<ImportRow, 'column' | 'reason'>, m: Texts): string {
	const text =
		(r.reason === 'invalid' && m.expects[r.column]) || (m.reasons[r.reason] ?? m.reasons.invalid);
	if (!r.column) return text;
	const label = m.fields[r.column];
	return `${label && label.toLowerCase() !== r.column ? `${label} (${r.column})` : r.column}: ${text}`;
}

const MONEY = ['price', 'initial_cost', 'unit_cost'];
const SIGNED = ['diff'];
const QTY = ['initial_stock', 'system', 'payment_term_days'];
// The unit is said with the quantity; the rest in this order.
const ORDER = [
	'parent',
	'phone',
	'payment_term_days',
	'price',
	'initial_stock',
	'initial_cost',
	'qty',
	'system',
	'diff',
	'reason',
	'unit_cost',
	'batch_code',
	'expiry_date'
];

/** What a line holds, as labels and values. */
export function rowValues(
	r: Pick<ImportRow, 'values' | 'column'>,
	signed: boolean,
	m: Messages,
	locale: 'id' | 'en'
): { key: string; label: string; value: string }[] {
	const v = r.values;
	const text = (k: string) => {
		if (k === 'qty') {
			const n = signed ? formatSigned(v[k], locale) : formatQty(v[k], locale);
			return `${n} ${v.unit ?? ''}`.trim();
		}
		if (MONEY.includes(k)) return formatCost(v[k], locale);
		if (SIGNED.includes(k)) return formatSigned(v[k], locale);
		if (QTY.includes(k)) return formatQty(v[k], locale);
		if (k === 'expiry_date') return formatDate(v[k], locale);
		if (k === 'reason') return (m.stock.reasons as Record<string, string>)[v[k]] ?? v[k];
		return v[k];
	};
	// A cell that could not be read has no value to show.
	return ORDER.filter((k) => v[k] && k !== r.column).map((k) => ({
		key: k,
		label: m.imports.fields[k] ?? k,
		value: text(k)
	}));
}
