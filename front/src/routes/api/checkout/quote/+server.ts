import { error, json } from '@sveltejs/kit';
import { ApiError, isLocale, type CheckoutDestination, type Locale } from '@sa-ecommerce/api';
import { customerApi } from '#lib/server/api.js';
import { shipmentsOf } from '#lib/checkout.js';
import { codesOf } from '#lib/promotions.js';
import { cartToken } from '#lib/server/cart.js';
import type { RequestHandler } from './$types';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Only the fields a quote needs, so the browser cannot send anything else on. */
function destinationOf(body: unknown): CheckoutDestination {
	const b = (body ?? {}) as Record<string, unknown>;
	if (typeof b.address_id === 'string' && b.address_id) return { address_id: b.address_id };
	const a = b.address as Record<string, unknown> | undefined;
	if (!a || typeof a !== 'object') return {};
	return {
		address: {
			recipient_name: str(a.recipient_name, 100) || '-',
			phone: str(a.phone, 20) || '-',
			address_line: str(a.address_line, 200) || '-',
			region_code: str(a.region_code, 13),
			postal_code: str(a.postal_code, 5) || undefined,
			latitude:
				typeof a.latitude === 'number' && typeof a.longitude === 'number' ? a.latitude : null,
			longitude:
				typeof a.latitude === 'number' && typeof a.longitude === 'number' ? a.longitude : null
		}
	};
}

/**
 * Delivery options for the checkout page as the shopper picks an address.
 * Relayed so the cart token and session stay in this server's cookies.
 */
export const POST: RequestHandler = async (event) => {
	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		error(400, 'Invalid JSON');
	}
	event.setHeaders({ 'cache-control': 'private, no-store' });
	try {
		const quote = await customerApi(event).checkout.quote(
			{
				...destinationOf(body),
				voucher_codes: codesOf((body as { voucher_codes?: unknown })?.voucher_codes),
				shipments: shipmentsOf((body as { shipments?: unknown })?.shipments)
			},
			cartToken(event.cookies),
			isLocale(event.url.searchParams.get('locale'))
				? (event.url.searchParams.get('locale') as Locale)
				: undefined
		);
		return json(quote);
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		return json(
			{ code: e.code, details: e.details ?? {} },
			{ status: e.status >= 500 ? 502 : e.status }
		);
	}
};
