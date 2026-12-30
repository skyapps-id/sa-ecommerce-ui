import { ApiError, fieldErrors, type Locale } from '@sa-ecommerce/api';
import { localizePath, type Messages } from './i18n/index';

/** Field errors keyed by the API's field name, value = the server's reason. */
export type FieldErrors = Record<string, string>;

/** What a failed form action returns: field reasons and/or one error code. */
export interface FormFailure {
	errors?: FieldErrors;
	code?: string;
}

/** Turns a thrown API error into a form failure; rethrows anything else. */
export function failureOf(e: unknown): FormFailure {
	if (!(e instanceof ApiError)) throw e;
	const errors = fieldErrors(e);
	return Object.keys(errors).length && e.code === 'VALIDATION_FAILED'
		? { errors }
		: { code: e.code, errors };
}

/**
 * Text for one field error. The server's reasons are English hints such as
 * "required" or "incorrect"; the field says what kind of value it wanted.
 */
export function fieldText(field: string, reason: string, m: Messages['auth']['errors']): string {
	if (reason === 'taken') return m.emailTaken;
	if (reason === 'disposable') return m.emailDisposable;
	if (reason === 'incorrect') return m.incorrect;
	if (field === 'region_code') return m.region;
	if ((field === 'latitude' || field === 'longitude') && reason.startsWith('required'))
		return m.pinRequired;
	if (field === 'bank_code') return m.bank;
	if (reason.includes("'required'") || reason === 'required') return m.required;
	if (field === 'email') return m.email;
	if (field === 'password' || field === 'new_password') return m.password;
	if (field === 'phone') return m.phone;
	if (field === 'account_number') return m.accountNumber;
	if (field === 'postal_code') return m.postalCode;
	if (field === 'latitude' || field === 'longitude') return m.pin;
	if (reason.includes("'max'") || reason.includes('at most')) return m.tooLong;
	if (reason.startsWith('required')) return m.required;
	return m.invalid;
}

/** A trimmed text field from form data. */
export function text(data: FormData, key: string): string {
	const v = data.get(key);
	return typeof v === 'string' ? v.trim() : '';
}

/** A password field: kept exactly as typed. */
export function secret(data: FormData, key: string): string {
	const v = data.get(key);
	return typeof v === 'string' ? v : '';
}

/**
 * Where to go after signing in: a path on this site from ?redirect=, else the
 * account page. Anything that could leave the site is ignored.
 */
export function afterSignIn(target: string | null, locale: Locale): string {
	if (target && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\')) {
		return target;
	}
	return localizePath('/account', locale);
}

/** The login page that comes back to `from` afterwards. */
export function loginHref(from: URL, locale: Locale): string {
	const back = encodeURIComponent(from.pathname + from.search);
	return `${localizePath('/login', locale)}?redirect=${back}`;
}
