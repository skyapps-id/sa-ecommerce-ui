import { describe, expect, it } from 'vitest';
import { maskNumber, refundAccountInput } from './bank';

function form(values: Record<string, string>) {
	const f = new FormData();
	for (const [k, v] of Object.entries(values)) f.set(k, v);
	return f;
}

describe('refundAccountInput', () => {
	it('names a saved account', () => {
		expect(refundAccountInput(form({ bank_account_id: 'a1' }))).toEqual({ bank_account_id: 'a1' });
	});
	it('reads a new one', () => {
		const typed = { bank_code: '014', account_number: ' 123456 ', account_holder: 'Siti' };
		expect(
			refundAccountInput(form({ ...typed, bank_account_id: 'other', save_account: 'on' }))
		).toEqual({ bank_code: '014', account_number: '123456', account_holder: 'Siti', save: true });
		expect(refundAccountInput(form(typed))?.save).toBe(false);
	});
	it('is nothing for an unpaid order', () => {
		expect(refundAccountInput(form({ reason: 'x' }))).toBeUndefined();
	});
});

it('masks all but the last four digits', () => {
	expect(maskNumber('1234567890')).toBe('•••• 7890');
	expect(maskNumber('1234')).toBe('1234');
});
