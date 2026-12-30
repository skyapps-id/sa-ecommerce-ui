import type { RefundAccountInput } from '@sa-ecommerce/api';
import { text } from './forms';

/** The API's limit per customer. */
export const MAX_BANK_ACCOUNTS = 5;

/** The choice "another account" in RefundAccountFields. */
export const OTHER_ACCOUNT = 'other';

/** 1234567890 → •••• 7890: enough to recognise one's own account. */
export function maskNumber(number: string): string {
	return number.length > 4 ? `•••• ${number.slice(-4)}` : number;
}

/** What RefundAccountFields sent; undefined when the form had none of it. */
export function refundAccountInput(form: FormData): RefundAccountInput | undefined {
	const id = text(form, 'bank_account_id');
	if (id && id !== OTHER_ACCOUNT) return { bank_account_id: id };
	if (!form.has('account_number')) return undefined;
	return {
		bank_code: text(form, 'bank_code'),
		account_number: text(form, 'account_number'),
		account_holder: text(form, 'account_holder'),
		save: form.get('save_account') === 'on'
	};
}
