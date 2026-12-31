import type { CheckoutGroup, OrderBranch, ShipmentChoice, ShippingOption } from '@sa-ecommerce/api';

export type Receive = 'deliver' | 'pickup';
/** The delivery picked for each branch that ships, by the branch's id. */
export type Picks = Record<string, string>;

export const keyOf = (o: Pick<ShippingOption, 'courier_code' | 'service_code'>) =>
	`${o.courier_code}|${o.service_code}`;

/**
 * What the shopper chooses from for one parcel. Collecting is a choice of its
 * own above the parcels, but with several of them each may differ.
 */
export function optionsOf(
	g: Pick<CheckoutGroup, 'options'>,
	receive: Receive,
	several: boolean
): ShippingOption[] {
	const pickup = g.options.filter((o) => o.kind === 'pickup');
	if (receive === 'pickup') return pickup;
	const brought = g.options.filter((o) => o.kind !== 'pickup');
	return several ? [...brought, ...pickup] : brought;
}

/** What was picked, else what the server took for it, else the first one. */
export function chosenOf(
	g: Pick<CheckoutGroup, 'branch'>,
	options: ShippingOption[],
	picks: Picks
): ShippingOption | null {
	return (
		options.find((o) => keyOf(o) === picks[g.branch.id]) ??
		options.find((o) => o.selected) ??
		options[0] ??
		null
	);
}

/**
 * The option that knows the price of the whole checkout: each is priced with
 * the others as the server took them, so the one that differs from that is
 * right. Null until every parcel has a delivery.
 */
export function pricedBy(chosen: (ShippingOption | null)[]): ShippingOption | null {
	if (chosen.some((o) => !o)) return null;
	return chosen.find((o) => !o?.selected) ?? chosen[0] ?? null;
}

/** Every parcel can be collected at its branch. */
export const canCollect = (groups: Pick<CheckoutGroup, 'options'>[]) =>
	groups.length > 0 && groups.every((g) => g.options.some((o) => o.kind === 'pickup'));

/** The city of a branch, or its name while another one here is in the same city. */
export function branchLabel(b: OrderBranch, all: OrderBranch[]): string {
	const twin = all.some((x) => x.id !== b.id && x.place === b.place);
	return (twin ? b.name : b.place) || b.name;
}

const isText = (v: unknown): v is string => typeof v === 'string' && v !== '' && v.length <= 100;

/** The deliveries from a request or a form field, without what is not one. */
export function shipmentsOf(value: unknown): ShipmentChoice[] {
	let list = value;
	if (typeof value === 'string') {
		try {
			list = JSON.parse(value);
		} catch {
			return [];
		}
	}
	if (!Array.isArray(list)) return [];
	return list
		.filter(
			(s) =>
				s && isText(s.branch_id) && isText(s.courier_code) && typeof s.service_code === 'string'
		)
		.slice(0, 20)
		.map((s) => ({
			branch_id: s.branch_id,
			courier_code: s.courier_code,
			service_code: s.service_code.slice(0, 100)
		}));
}

export const picksOf = (shipments: ShipmentChoice[]): Picks =>
	Object.fromEntries(shipments.map((s) => [s.branch_id, keyOf(s)]));

/** "Jakarta", or "Jakarta +1" where little fits. */
export const placesShort = (places: string[]): string =>
	places.length > 1 ? `${places[0]} +${places.length - 1}` : (places[0] ?? '');
