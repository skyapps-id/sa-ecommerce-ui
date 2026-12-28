import { describe, expect, it } from 'vitest';
import type { Address } from '@sa-ecommerce/api';
import {
	addressInput,
	addressLines,
	addressValues,
	inputOf,
	isPinned,
	labelKind,
	needsPin,
	needsRegion
} from './address';

const saved: Address = {
	id: '1',
	label: 'Rumah',
	recipient_name: 'Budi',
	phone: '081234567890',
	address_line: 'Jl. Merdeka 1',
	village: 'Gambir',
	district: 'Gambir',
	city: 'Kota Administrasi Jakarta Pusat',
	province: 'DKI Jakarta',
	region_code: '31.71.01.1001',
	postal_code: '10110',
	latitude: -6.1754,
	longitude: 106.8272,
	note: '',
	is_default: true,
	updated_at: '2026-12-28T00:00:00Z'
};

describe('address helpers', () => {
	it('reads the form and keeps the default flag apart', () => {
		const d = new FormData();
		d.set('label', ' Kantor ');
		d.set('region_code', '31.71.01.1001');
		d.set('postal_code', '');
		const v = addressValues(d);
		expect(v.label).toBe('Kantor');
		const input = addressInput(v, true);
		expect(input.is_default).toBe(true);
		expect(input.region_code).toBe('31.71.01.1001');
		expect(input.latitude).toBeNull();
	});

	it('sends a pin only when both coordinates are numbers', () => {
		const d = new FormData();
		d.set('latitude', '-6.2');
		d.set('longitude', 'abc');
		expect(addressInput(addressValues(d), false)).toMatchObject({
			latitude: null,
			longitude: null
		});
		d.set('longitude', '106.8');
		expect(addressInput(addressValues(d), false)).toMatchObject({
			latitude: -6.2,
			longitude: 106.8
		});
	});

	it('sends a saved address back without server-only fields', () => {
		const input = inputOf(saved);
		expect(input).not.toHaveProperty('id');
		expect(input).not.toHaveProperty('village');
		expect(input).toMatchObject({ region_code: '31.71.01.1001', latitude: -6.1754 });
	});

	it('knows old addresses and pins', () => {
		expect(needsRegion(saved)).toBe(false);
		expect(needsRegion({ ...saved, region_code: '' })).toBe(true);
		expect(isPinned(saved)).toBe(true);
		expect(isPinned({ latitude: null, longitude: null })).toBe(false);
		expect(needsPin(saved)).toBe(false);
		expect(needsPin({ ...saved, longitude: null })).toBe(true);
	});

	it('formats the card lines', () => {
		expect(addressLines(saved)).toEqual([
			'Jl. Merdeka 1',
			'Gambir, Gambir',
			'Kota Administrasi Jakarta Pusat, DKI Jakarta 10110'
		]);
	});
});

describe('labelKind', () => {
	it('reads labels in both languages', () => {
		expect(labelKind('Rumah')).toBe('home');
		expect(labelKind('Rumah Ibu')).toBe('home');
		expect(labelKind('Office')).toBe('office');
		expect(labelKind('Kantor')).toBe('office');
		expect(labelKind('Apartemen')).toBe('apartment');
		expect(labelKind('Kos')).toBe('boarding');
		expect(labelKind('Boarding house')).toBe('boarding');
		expect(labelKind('Gudang')).toBe('other');
	});
});
