import type { Address, AddressInput } from '@sa-ecommerce/api';
import { text } from './forms';

/** Most addresses a customer may keep; the server's entity.MaxAddresses. */
export const MAX_ADDRESSES = 20;

/** Text fields of the address form. */
export const ADDRESS_FIELDS = [
	'label',
	'recipient_name',
	'phone',
	'address_line',
	'region_code',
	'postal_code',
	'note',
	'latitude',
	'longitude'
] as const;

export type AddressValues = Record<(typeof ADDRESS_FIELDS)[number], string>;

export function addressValues(data: FormData): AddressValues {
	return Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, text(data, f)])) as AddressValues;
}

function coordinate(s: string): number | null {
	if (!s) return null;
	const n = Number(s);
	return Number.isFinite(n) ? n : null;
}

export function addressInput(values: AddressValues, isDefault: boolean): AddressInput {
	const { latitude, longitude, ...rest } = values;
	const lat = coordinate(latitude);
	const lng = coordinate(longitude);
	const pinned = lat !== null && lng !== null;
	return {
		...rest,
		latitude: pinned ? lat : null,
		longitude: pinned ? lng : null,
		is_default: isDefault
	};
}

/** A saved address as form values, to edit it. */
export function valuesOf(a: Address): AddressValues {
	return {
		label: a.label,
		recipient_name: a.recipient_name,
		phone: a.phone,
		address_line: a.address_line,
		region_code: a.region_code,
		postal_code: a.postal_code,
		note: a.note,
		latitude: a.latitude == null ? '' : String(a.latitude),
		longitude: a.longitude == null ? '' : String(a.longitude)
	};
}

/** An address as the API needs it back, e.g. to make it the default. */
export function inputOf(a: Address): AddressInput {
	return addressInput(valuesOf(a), a.is_default);
}

/** Saved before regions existed: must be completed before it can be updated. */
export function needsRegion(a: Address): boolean {
	return !a.region_code;
}

/** Saved before pins were required: must be pinned before shipping to it. */
export function needsPin(a: Pick<Address, 'latitude' | 'longitude'>): boolean {
	return !isPinned(a);
}

export function isPinned(a: Pick<Address, 'latitude' | 'longitude'>): boolean {
	return a.latitude != null && a.longitude != null;
}

/** Lines for a saved address card. */
export function addressLines(a: Address): string[] {
	return [
		a.address_line,
		[a.village, a.district].filter(Boolean).join(', '),
		[[a.city, a.province].filter(Boolean).join(', '), a.postal_code].filter(Boolean).join(' ')
	].filter(Boolean);
}

export type LabelKind = 'home' | 'office' | 'apartment' | 'boarding' | 'other';

const LABEL_KINDS: [LabelKind, RegExp][] = [
	['apartment', /apart|apt/i],
	['boarding', /\bkos|kost|boarding|dorm/i],
	['office', /kantor|office|toko|shop|work/i],
	['home', /rumah|home|house/i]
];

/** What a label names, in either language, to pick the card's icon. */
export function labelKind(label: string): LabelKind {
	return LABEL_KINDS.find(([, re]) => re.test(label))?.[0] ?? 'other';
}
