import {
	parseRupiahInput,
	type ShippingSettings,
	type ShippingSettingsInput
} from '@sa-ecommerce/api';
import type { Messages } from './i18n/index';

/** The server's MaxZones. */
export const MAX_ZONES = 200;

export interface ZoneRow {
	/** Stable key for the row while it is edited. */
	key: number;
	region_code: string;
	price: string;
	etd: string;
}

/** The settings as the form edits them: numbers and money as typed text. */
export interface ShippingForm {
	origin: ShippingSettingsInput['origin'] & { postal_code: string };
	enabled_couriers: string[];
	store: {
		enabled: boolean;
		name: string;
		max_weight_gram: string;
		zones: ZoneRow[];
		cod: { enabled: boolean; max_total: string; guest_allowed: boolean };
	};
	pickup: ShippingSettingsInput['pickup'];
}

let nextKey = 1;
export const newZone = (): ZoneRow => ({ key: nextKey++, region_code: '', price: '', etd: '' });

export function formOf(s: ShippingSettings): ShippingForm {
	const o = s.origin;
	return {
		origin: {
			contact_name: o.contact_name,
			phone: o.phone,
			address_line: o.address_line,
			region_code: o.region_code,
			postal_code: o.postal_code,
			latitude: o.latitude,
			longitude: o.longitude
		},
		enabled_couriers: [...s.enabled_couriers],
		store: {
			enabled: s.store_courier.enabled,
			name: s.store_courier.name,
			max_weight_gram: String(s.store_courier.max_weight_gram),
			zones: s.store_courier.zones.map((z) => ({
				key: nextKey++,
				region_code: z.region_code,
				price: z.price,
				etd: z.etd
			})),
			cod: {
				...s.store_courier.cod,
				max_total: s.store_courier.cod.max_total === '0' ? '' : s.store_courier.cod.max_total
			}
		},
		pickup: { ...s.pickup }
	};
}

export function inputOf(f: ShippingForm): ShippingSettingsInput {
	const weight = Number(f.store.max_weight_gram.replace(/\./g, '').trim() || '0');
	return {
		origin: { ...f.origin, postal_code: f.origin.postal_code.trim() },
		enabled_couriers: f.enabled_couriers,
		store_courier: {
			enabled: f.store.enabled,
			name: f.store.name.trim(),
			// Not a whole number: sent as -1 so the server names the field.
			max_weight_gram: Number.isInteger(weight) ? weight : -1,
			zones: f.store.zones.map((z) => ({
				region_code: z.region_code,
				price: parseRupiahInput(z.price) || '0',
				etd: z.etd.trim()
			})),
			cod: { ...f.store.cod, max_total: parseRupiahInput(f.store.cod.max_total) || '0' }
		},
		pickup: f.pickup
	};
}

/** Admin text for a field the server rejected, keyed like "store_courier.zones[2].price". */
export function errorText(key: string, reason: string, m: Messages['shipping']['errors']): string {
	if (reason.includes('at most') && reason.includes('characters')) return m.tooLong;
	if (key === 'origin.phone') return m.phone;
	if (key === 'origin.region_code') return m.region;
	if (key === 'origin.postal_code') return m.postalCode;
	if (key === 'origin.latitude' || key === 'origin.longitude') return m.pin;
	if (key === 'store_courier.max_weight_gram') return m.weight;
	if (key === 'store_courier.zones') return m.zones;
	if (key === 'store_courier.cod.max_total') return m.price;
	if (key === 'pickup.address') return m.pickupAddress;
	if (/^store_courier\.zones\[\d+\]\.region_code$/.test(key)) return m.zoneRegion;
	if (/^store_courier\.zones\[\d+\]\.price$/.test(key)) return m.price;
	return reason;
}
