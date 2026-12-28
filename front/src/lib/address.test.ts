import { describe, expect, it } from 'vitest';
import type { Address } from '@sa-ecommerce/api';
import { addressInput, addressLines, addressValues, inputOf } from './address';

const saved: Address = {
	id: '1',
	label: 'Rumah',
	recipient_name: 'Budi',
	phone: '081234567890',
	address_line: 'Jl. Merdeka 1',
	district: 'Gambir',
	city: 'Jakarta Pusat',
	province: 'DKI Jakarta',
	postal_code: '10110',
	note: '',
	is_default: true,
	updated_at: '2026-12-28T00:00:00Z'
};

describe('address helpers', () => {
	it('reads the form and keeps the default flag apart', () => {
		const d = new FormData();
		d.set('label', ' Kantor ');
		d.set('postal_code', '10220');
		const v = addressValues(d);
		expect(v.label).toBe('Kantor');
		expect(v.city).toBe('');
		expect(addressInput(v, true).is_default).toBe(true);
	});

	it('sends a saved address back without server-only fields', () => {
		const input = inputOf(saved);
		expect(input).not.toHaveProperty('id');
		expect(input).not.toHaveProperty('updated_at');
		expect(input.postal_code).toBe('10110');
	});

	it('formats the card lines', () => {
		expect(addressLines(saved)).toEqual([
			'Jl. Merdeka 1',
			'Gambir, Jakarta Pusat',
			'DKI Jakarta 10110'
		]);
	});
});
