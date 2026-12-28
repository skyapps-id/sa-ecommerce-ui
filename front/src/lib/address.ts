import type { Address, AddressInput } from '@sa-ecommerce/api';
import { text } from './forms';

/** Form fields of an address, in display order. */
export const ADDRESS_FIELDS = [
	'label',
	'recipient_name',
	'phone',
	'address_line',
	'district',
	'city',
	'province',
	'postal_code',
	'note'
] as const;

export type AddressValues = Record<(typeof ADDRESS_FIELDS)[number], string>;

export function addressValues(data: FormData): AddressValues {
	return Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, text(data, f)])) as AddressValues;
}

export function addressInput(values: AddressValues, isDefault: boolean): AddressInput {
	return { ...values, is_default: isDefault };
}

/** An address as the API needs it back, e.g. to make it the default. */
export function inputOf(a: Address): AddressInput {
	const {
		label,
		recipient_name,
		phone,
		address_line,
		district,
		city,
		province,
		postal_code,
		note
	} = a;
	return {
		label,
		recipient_name,
		phone,
		address_line,
		district,
		city,
		province,
		postal_code,
		note
	};
}

/** One line for a saved address card. */
export function addressLines(a: Address): string[] {
	return [
		a.address_line,
		[a.district, a.city].filter(Boolean).join(', '),
		[a.province, a.postal_code].filter(Boolean).join(' ')
	];
}
