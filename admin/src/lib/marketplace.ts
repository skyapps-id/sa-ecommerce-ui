import type {
	MarketplaceApp,
	MarketplaceMode,
	MarketplaceOrderStatus,
	MarketplaceOrderSummary,
	MarketplaceShop,
	MarketplaceWalletAccount,
	MarketplaceWalletEntry,
	MarketplaceWalletKind,
	MarketplaceWalletState
} from '@sa-ecommerce/api';
import type { Messages } from './i18n/index';

// The store's shops on Shopee (server RFC 0031). Shopee runs the orders; the
// dashboard shows them, and what they did to stock and money.

type Badge = 'muted' | 'success' | 'warning' | 'destructive' | 'secondary';

export const MARKET_STATUSES: MarketplaceOrderStatus[] = [
	'unpaid',
	'to_ship',
	'packed',
	'shipped',
	'delivered',
	'completed',
	'cancelled'
];

export const marketBadge: Record<MarketplaceOrderStatus, Badge> = {
	unpaid: 'muted',
	to_ship: 'secondary',
	packed: 'secondary',
	shipped: 'secondary',
	delivered: 'secondary',
	completed: 'success',
	cancelled: 'destructive'
};

export const shopBadge: Record<MarketplaceShop['status'], Badge> = {
	connected: 'success',
	expired: 'warning',
	disconnected: 'muted'
};

export type Need = keyof Messages['marketplace']['orders']['needs'];

/** What staff must do about an order, the same as the server counts. */
export function needsOf(
	o: Pick<MarketplaceOrderSummary, 'hold' | 'cancel_requested' | 'return_requested' | 'goods_open'>
): Need[] {
	const out: Need[] = [];
	if (o.hold === 'unmapped' || o.hold === 'stock') out.push(o.hold);
	if (o.cancel_requested) out.push('cancel');
	if (o.return_requested) out.push('return');
	if (o.goods_open) out.push('goods');
	return out;
}

/** Where the shop's owner works at Shopee. */
export function sellerCenter(mode: MarketplaceMode, apiUrl: string): string {
	switch (mode) {
		case 'simulator':
			return `${apiUrl.replace(/\/+$/, '')}/v1/sandbox/shopee`;
		case 'sandbox':
			return 'https://seller.test-stable.shopee.co.id';
		default:
			return 'https://seller.shopee.co.id/portal/sale/order';
	}
}

/** What an event of an order says; notes of the server are codes, others what people typed. */
export function eventText(
	e: { event: string; note: string },
	m: Messages,
	rupiah: (v: string) => string
): { title: string; note: string } {
	const mo = m.marketplace.orders;
	const title = mo.events[e.event] ?? e.event;
	const cut = e.note.indexOf(': ');
	const code = cut < 0 ? e.note : e.note.slice(0, cut);
	const rest = cut < 0 ? '' : e.note.slice(cut + 2);
	switch (e.event) {
		case 'received':
			return { title, note: mo.status[code as MarketplaceOrderStatus] ?? e.note };
		case 'status':
			return { title: mo.status[code as MarketplaceOrderStatus] ?? code, note: rest };
		case 'hold':
			return {
				title: code === 'external' ? mo.external : (mo.needs[code as Need] ?? title),
				note: rest
			};
		case 'settled':
			return { title, note: rupiah(e.note) };
		default:
			return { title, note: e.note };
	}
}

/** Saving these keys disconnects the shops there are: another app, or another side of Shopee. */
export const changesApp = (
	old: Pick<MarketplaceApp, 'mode' | 'partner_id'>,
	next: { mode: MarketplaceMode; partner_id: string }
): boolean =>
	next.mode !== old.mode ||
	(next.mode !== 'simulator' && !!old.partner_id && next.partner_id !== old.partner_id);

/** The spare stock as typed; null when it is not a whole number the server takes. */
export function bufferInput(s: string): number | null {
	const v = s.trim() || '0';
	return /^\d{1,4}$/.test(v) && Number(v) <= 1000 ? Number(v) : null;
}

/** An address that Shopee cannot reach. */
export const isLocal = (url: string): boolean => /^https?:\/\/(localhost|127\.|\[::1\])/.test(url);

// --- The balance at Shopee -----------------------------------------------------------

export const WALLET_KINDS: MarketplaceWalletKind[] = [
	'order',
	'ads',
	'affiliate',
	'adjustment',
	'withdrawal',
	'withdrawal_cancelled',
	'other'
];

export const walletBadge: Record<MarketplaceWalletState, Badge> = {
	open: 'warning',
	booked: 'success',
	matched: 'muted',
	ignored: 'muted'
};

/** What Shopee has more than the books; null while its balance is unknown. */
export const walletDifference = (
	a: Pick<MarketplaceWalletAccount, 'balance' | 'theirs'>
): number | null => (a.theirs === null ? null : Number(a.theirs) - Number(a.balance));

/** Why an open change waits for staff. `problem` is an error code, `reason` its text. */
export function walletWhy(
	e: Pick<MarketplaceWalletEntry, 'kind' | 'problem' | 'voided'>,
	m: Messages,
	reason: (code: string) => string
): string {
	const mw = m.marketplace.wallet;
	if (e.voided) return mw.why.voided;
	if (e.problem) return mw.problem(reason(e.problem));
	return e.kind in mw.why ? mw.why[e.kind as keyof typeof mw.why] : mw.why.pending;
}
