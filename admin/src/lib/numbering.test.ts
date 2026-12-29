import { describe, expect, it } from 'vitest';
import { formatProblem, orderFormatProblem, renderNumber, renderOrderNumber } from './numbering';

describe('formatProblem', () => {
	it.each([
		['{PREFIX}-{YYYY}-{SEQ}', 'yearly', null],
		['{PREFIX}{SEQ}', 'never', null],
		['{PREFIX}{SEQ}', 'yearly', 'needs_year'],
		['{YY}-{SEQ}', 'monthly', 'needs_month'],
		['{MM}-{SEQ}', 'monthly', 'needs_month'],
		['{YY}{MM}-{SEQ}', 'daily', 'needs_day'],
		['{YY}{MM}{DD}-{SEQ}', 'daily', null],
		['{YYYY}', 'yearly', 'seq_once'],
		['{SEQ}{SEQ}', 'never', 'seq_once'],
		['{seq}{SEQ}', 'never', 'unknown_token'],
		['{SEQ}{', 'never', 'characters'],
		['{SEQ}' + 'A'.repeat(60), 'never', 'too_long']
	])('%s, reset %s: %s', (format, reset, want) => {
		expect(formatProblem(format, reset)).toBe(want);
	});
});

describe('renderNumber', () => {
	it('fills every token', () => {
		const c = { prefix: 'PB', format: '{PREFIX}/{YYYY}/{YY}{MM}{DD}/{SEQ}', padding: 4 };
		expect(renderNumber(c, 7, '2026-12-09')).toBe('PB/2026/261209/0007');
		expect(renderNumber(c, 12345, '2026-12-09')).toBe('PB/2026/261209/12345');
	});
});

describe('order numbers', () => {
	const f = { prefix: 'SA', format: '{PREFIX}-{YY}{MM}{DD}-{RAND}', random_length: 5 };

	it('shows a sample', () => {
		expect(renderOrderNumber(f, '2026-12-29')).toBe('SA-261229-7KQ2M');
	});

	it.each([
		[f.format, null],
		['{RAND}', null],
		['{YY}/{RAND}', 'characters'],
		['{YY}', 'rand_once'],
		['{RAND}{RAND}', 'rand_once'],
		['{RAND}{SEQ}', 'unknown_token'],
		['{RAND}' + 'A'.repeat(26), 'too_long']
	])('%s: %s', (format, want) => {
		expect(orderFormatProblem({ ...f, format })).toBe(want);
	});
});
