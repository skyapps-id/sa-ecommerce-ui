import { describe, expect, it } from 'vitest';
import type { ShippingSettings } from '@sa-ecommerce/api';
import { id } from './i18n/id';
import { errorText, formOf, inputOf } from './shipping';

const settings: ShippingSettings = {
	couriers: [{ provider: 'sandbox', code: 'kilat', name: 'Kilat' }],
	enabled_couriers: ['sandbox:kilat'],
	origin: {
		contact_name: 'Toko',
		phone: '0812',
		address_line: 'Jl. A',
		region_code: '32.73.01.1002',
		postal_code: '40153',
		village: 'Gegerkalong',
		district: 'Sukasari',
		city: 'Kota Bandung',
		province: 'Jawa Barat',
		latitude: null,
		longitude: null
	},
	store_courier: {
		enabled: true,
		name: 'Kurir Toko',
		max_weight_gram: 5000,
		zones: [{ region_code: '32.73', name: 'Kota Bandung', price: '5000', etd: '2-4 jam' }],
		cod: { enabled: true, max_total: '0', guest_allowed: false }
	},
	pickup: { enabled: false, name: 'Ambil di toko', address: '', hours: '', instructions: '' }
};

describe('shipping form', () => {
	it('round-trips the settings', () => {
		const input = inputOf(formOf(settings));
		expect(input.store_courier).toEqual({
			enabled: true,
			name: 'Kurir Toko',
			max_weight_gram: 5000,
			zones: [{ region_code: '32.73', price: '5000', etd: '2-4 jam' }],
			cod: { enabled: true, max_total: '0', guest_allowed: false }
		});
		expect(input.origin.region_code).toBe('32.73.01.1002');
		expect(input.enabled_couriers).toEqual(['sandbox:kilat']);
	});

	it('reads typed rupiah and weights', () => {
		const f = formOf(settings);
		f.store.zones[0].price = 'Rp 12.500';
		f.store.max_weight_gram = '10.000';
		expect(f.store.cod.max_total).toBe('');
		f.store.cod.max_total = '1.000.000';
		const input = inputOf(f);
		expect(input.store_courier.zones[0].price).toBe('12500');
		expect(input.store_courier.cod.max_total).toBe('1000000');
		expect(input.store_courier.max_weight_gram).toBe(10000);
		f.store.max_weight_gram = 'abc';
		expect(inputOf(f).store_courier.max_weight_gram).toBe(-1);
	});

	it('names zone errors', () => {
		const m = id.shipping.errors;
		expect(errorText('store_courier.zones[3].price', 'whole rupiah', m)).toBe(m.price);
		expect(errorText('store_courier.zones[0].region_code', 'area listed twice', m)).toBe(
			m.zoneRegion
		);
		expect(errorText('pickup.name', 'at most 100 characters', m)).toBe(m.tooLong);
	});
});
