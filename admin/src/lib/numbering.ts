import type { NumberFormatInput, NumberReset, OrderNumberFormat } from '@sa-ecommerce/api';

export const TOKENS = ['{PREFIX}', '{YYYY}', '{YY}', '{MM}', '{DD}', '{SEQ}'] as const;
export const RESETS: NumberReset[] = ['daily', 'monthly', 'yearly', 'never'];

export type FormatProblem =
	| 'too_long'
	| 'characters'
	| 'unknown_token'
	| 'seq_once'
	| 'needs_year'
	| 'needs_month'
	| 'needs_day';

const TOKEN = /\{[^{}]*\}/g;
const TEXT = /^[A-Za-z0-9 ./_#-]*$/;

export const prefixValid = (prefix: string) => TEXT.test(prefix);

/** Why the server would refuse a format, or null. */
export function formatProblem(format: string, reset: string): FormatProblem | null {
	if (format.length > 60) return 'too_long';
	const tokens: string[] = format.match(TOKEN) ?? [];
	if (tokens.some((tok) => !(TOKENS as readonly string[]).includes(tok))) return 'unknown_token';
	if (!TEXT.test(format.replace(TOKEN, ''))) return 'characters';
	if (tokens.filter((tok) => tok === '{SEQ}').length !== 1) return 'seq_once';
	const year = tokens.includes('{YYYY}') || tokens.includes('{YY}');
	const month = year && tokens.includes('{MM}');
	if (reset === 'daily' && !(month && tokens.includes('{DD}'))) return 'needs_day';
	if (reset === 'monthly' && !month) return 'needs_month';
	if (reset === 'yearly' && !year) return 'needs_year';
	return null;
}

/** The number seq gives on a date like 2026-12-29. */
export function renderNumber(
	c: Pick<NumberFormatInput, 'prefix' | 'format' | 'padding'>,
	seq: number,
	date: string
): string {
	return render(c.format, c.prefix, date, '{SEQ}', String(seq).padStart(c.padding, '0'));
}

function render(format: string, prefix: string, date: string, token: string, value: string) {
	const [year, month, day] = date.split('-');
	const values: Record<string, string> = {
		'{PREFIX}': prefix,
		'{YYYY}': year,
		'{YY}': year.slice(2),
		'{MM}': month,
		'{DD}': day,
		[token]: value
	};
	return format.replace(TOKEN, (tok) => values[tok] ?? tok);
}

// Online orders: a random part instead of a counter (server RFC 0010 §10).

export const ORDER_TOKENS = ['{PREFIX}', '{YYYY}', '{YY}', '{MM}', '{DD}', '{RAND}'] as const;
export const RANDOM_LENGTHS = [5, 6, 7, 8, 9, 10];

export type OrderFormatProblem = 'too_long' | 'characters' | 'unknown_token' | 'rand_once';

const ORDER_TEXT = /^[A-Z0-9-]*$/;

export const orderPrefixValid = (prefix: string) => ORDER_TEXT.test(prefix);

/** An example of the random part. */
export const randomSample = (length: number) => '7KQ2MX4RTB'.slice(0, length);

export const renderOrderNumber = (f: OrderNumberFormat, date: string) =>
	render(f.format, f.prefix, date, '{RAND}', randomSample(f.random_length));

/** Why the server would refuse an order number format, or null. */
export function orderFormatProblem(f: OrderNumberFormat): OrderFormatProblem | null {
	const tokens: string[] = f.format.match(TOKEN) ?? [];
	if (tokens.some((tok) => !(ORDER_TOKENS as readonly string[]).includes(tok)))
		return 'unknown_token';
	if (!ORDER_TEXT.test(f.format.replace(TOKEN, ''))) return 'characters';
	if (tokens.filter((tok) => tok === '{RAND}').length !== 1) return 'rand_once';
	if (f.format.length > 60 || renderOrderNumber(f, '2026-12-29').length > 30) return 'too_long';
	return null;
}
