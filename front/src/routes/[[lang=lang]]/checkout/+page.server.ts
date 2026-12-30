import { fail, redirect } from '@sveltejs/kit';
import {
	ApiError,
	type Address,
	type CheckoutQuote,
	type PickupInfo,
	type PlaceOrderInput
} from '@sa-ecommerce/api';
import { needsPin, needsRegion } from '#lib/address.js';
import { failureOf, text } from '#lib/forms.js';
import { localeFromParam, localizePath } from '#lib/i18n/index.js';
import { codesOf } from '#lib/promotions.js';
import { customerApi } from '#lib/server/api.js';
import { cartApi, cartToken, forgetCartCount } from '#lib/server/cart.js';
import { paymentOptions } from '#lib/server/order-page.js';
import { rememberOrder, toPayment } from '#lib/server/orders.js';
import type { Actions, PageServerLoad } from './$types';

/** What the shopper typed, given back after a failed attempt. */
const FIELDS = [
	'contact_name',
	'email',
	'phone',
	'mode',
	'address_id',
	'recipient_name',
	'recipient_phone',
	'address_line',
	'region_code',
	'postal_code',
	'address_note',
	'latitude',
	'longitude',
	'option',
	'note',
	'payment_method',
	'voucher_codes'
] as const;
/** Followed by the variant id. */
const ITEM_NOTE = 'item_note.';
export type CheckoutValues = Partial<
	Record<(typeof FIELDS)[number] | `${typeof ITEM_NOTE}${string}`, string>
>;

/** Both or neither: a half pin is no pin. */
function coordinates(lat = '', lng = '') {
	const a = Number(lat);
	const b = Number(lng);
	return lat && lng && Number.isFinite(a) && Number.isFinite(b)
		? { latitude: a, longitude: b }
		: { latitude: null, longitude: null };
}

const KEY = /^[A-Za-z0-9-]{16,64}$/;

export const load: PageServerLoad = async (event) => {
	// Prices, stock and rates are read fresh every time (server RFC 0004 §4).
	event.setHeaders({ 'cache-control': 'private, no-store' });
	const locale = localeFromParam(event.params.lang);
	const toCart = localizePath('/cart', locale);

	let cart;
	try {
		cart = await cartApi(event, locale).current();
	} catch (e) {
		if (e instanceof ApiError) redirect(303, toCart);
		throw e;
	}
	if (cart.items.length === 0 || cart.has_problems) redirect(303, toCart);

	const api = customerApi(event);
	const customer = event.locals.customer;
	let addresses: Address[] = [];
	if (customer) {
		try {
			addresses = (await api.account.addresses.list()).list.filter((a) => !needsRegion(a));
		} catch (e) {
			if (!(e instanceof ApiError)) throw e;
		}
	}
	// Unpinned addresses are listed but cannot be shipped to (RFC 0007 W10).
	const usable = addresses.filter((a) => !needsPin(a));
	const first = usable.find((a) => a.is_default) ?? usable[0];

	const options = paymentOptions(event);

	// The first quote: the shopper's main address, or pick-up only for a guest.
	let quote: (CheckoutQuote & { pickup: PickupInfo | null }) | null = null;
	try {
		quote = await api.checkout.quote(
			first ? { address_id: first.id } : {},
			cartToken(event.cookies),
			locale
		);
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		if (e.code === 'CART_EMPTY' || e.code === 'CART_NOT_READY') redirect(303, toCart);
	}

	return {
		cart,
		methods: (await options).methods,
		addresses,
		firstAddressId: first?.id ?? '',
		signedIn: !!customer,
		quote,
		contact: {
			name: customer?.name ?? '',
			email: customer?.email ?? '',
			phone: customer?.phone ?? ''
		},
		// One key per checkout page: a retried submit returns the same order.
		idempotencyKey: crypto.randomUUID()
	};
};

export const actions: Actions = {
	place: async (event) => {
		const locale = localeFromParam(event.params.lang);
		const data = await event.request.formData();
		const values = Object.fromEntries(FIELDS.map((f) => [f, text(data, f)])) as CheckoutValues;
		const itemNotes: Record<string, string> = {};
		for (const field of data.keys()) {
			if (!field.startsWith(ITEM_NOTE)) continue;
			const note = text(data, field);
			itemNotes[field.slice(ITEM_NOTE.length)] = note;
			values[field as `${typeof ITEM_NOTE}${string}`] = note;
		}
		const key = text(data, 'idempotency_key');
		const [courier_code = '', service_code = ''] = (values.option ?? '').split('|');
		if (!KEY.test(key) || !courier_code) {
			return fail(400, {
				values,
				code: courier_code ? 'INVALID_REQUEST' : 'SHIPPING_UNAVAILABLE',
				errors: {} as Record<string, string>
			});
		}

		const input: PlaceOrderInput = {
			contact_name: values.contact_name ?? '',
			email: values.email ?? '',
			phone: values.phone ?? '',
			courier_code,
			service_code,
			expected_total: text(data, 'expected_total'),
			note: values.note,
			item_notes: itemNotes,
			payment_method: values.payment_method || undefined,
			voucher_codes: codesOf(values.voucher_codes)
		};
		if (values.mode === 'saved') {
			input.address_id = values.address_id;
		} else if (values.mode === 'new') {
			input.address = {
				recipient_name: values.recipient_name || input.contact_name,
				phone: values.recipient_phone || input.phone,
				address_line: values.address_line ?? '',
				region_code: values.region_code ?? '',
				postal_code: values.postal_code || undefined,
				...coordinates(values.latitude, values.longitude),
				note: values.address_note
			};
		}

		let placed;
		try {
			placed = await customerApi(event).checkout.place(
				input,
				key,
				cartToken(event.cookies),
				locale
			);
		} catch (e) {
			const status = e instanceof ApiError && e.status < 500 ? e.status : 503;
			return fail(status, {
				values,
				code: undefined as string | undefined,
				errors: {},
				...failureOf(e)
			});
		}

		rememberOrder(event.cookies, placed.order.order_no, placed.access_token);
		forgetCartCount(event.cookies);
		// Straight to the payment page, or to the order page with the code to pay with.
		const orderPage = localizePath(`/orders/${placed.order.order_no}`, locale);
		if (!placed.redirect_url) redirect(303, orderPage);
		toPayment(placed.redirect_url, orderPage);
	}
};
