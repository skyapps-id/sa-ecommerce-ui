import { describe, expect, it } from 'vitest';
import { ApiError } from '@sa-ecommerce/api';
import { afterSignIn, failureOf, fieldText, loginHref, secret, text } from './forms';
import { messages } from './i18n/index';

const m = messages('id').auth.errors;

describe('fieldText', () => {
	it('picks text by reason, then by field', () => {
		expect(fieldText('email', 'taken', m)).toBe(m.emailTaken);
		expect(fieldText('email', 'disposable', m)).toBe(m.emailDisposable);
		expect(fieldText('latitude', 'required: pin the address on the map', m)).toBe(m.pinRequired);
		expect(fieldText('latitude', 'outside Indonesia', m)).toBe(m.pin);
		expect(fieldText('current_password', 'incorrect', m)).toBe(m.incorrect);
		expect(fieldText('name', "validation failed on 'required'", m)).toBe(m.required);
		expect(fieldText('email', "validation failed on 'email'", m)).toBe(m.email);
		expect(fieldText('new_password', "validation failed on 'min'", m)).toBe(m.password);
		expect(fieldText('phone', '8 to 15 digits, may start with +', m)).toBe(m.phone);
		expect(fieldText('postal_code', '5 digits', m)).toBe(m.postalCode);
		expect(fieldText('label', 'required, at most 30 characters', m)).toBe(m.tooLong);
		expect(fieldText('label', 'something else', m)).toBe(m.invalid);
	});
});

describe('failureOf', () => {
	it('splits field errors from error codes', () => {
		const invalid = new ApiError(400, 'VALIDATION_FAILED', 'x', {
			email: "validation failed on 'email'"
		});
		expect(failureOf(invalid)).toEqual({ errors: { email: "validation failed on 'email'" } });
		const taken = new ApiError(409, 'EMAIL_TAKEN', 'x', { email: 'taken' });
		expect(failureOf(taken)).toEqual({ code: 'EMAIL_TAKEN', errors: { email: 'taken' } });
		expect(failureOf(new ApiError(401, 'INVALID_CREDENTIALS', 'x'))).toEqual({
			code: 'INVALID_CREDENTIALS',
			errors: {}
		});
		expect(() => failureOf(new Error('boom'))).toThrow('boom');
	});
});

describe('redirects', () => {
	it('stays on this site after signing in', () => {
		expect(afterSignIn('/en/account/addresses', 'en')).toBe('/en/account/addresses');
		expect(afterSignIn(null, 'en')).toBe('/en/account');
		expect(afterSignIn('https://evil.example', 'id')).toBe('/account');
		expect(afterSignIn('//evil.example', 'id')).toBe('/account');
		expect(afterSignIn('/\\evil.example', 'id')).toBe('/account');
	});

	it('returns to the page that needed a login', () => {
		expect(loginHref(new URL('http://s/en/account/addresses?edit=1'), 'en')).toBe(
			'/en/login?redirect=%2Fen%2Faccount%2Faddresses%3Fedit%3D1'
		);
	});
});

describe('form data', () => {
	it('trims text but not passwords', () => {
		const d = new FormData();
		d.set('name', '  Budi ');
		d.set('password', ' rahasia ');
		expect(text(d, 'name')).toBe('Budi');
		expect(text(d, 'missing')).toBe('');
		expect(secret(d, 'password')).toBe(' rahasia ');
	});
});
