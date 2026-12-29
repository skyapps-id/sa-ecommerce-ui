import { redirect } from '@sveltejs/kit';
import type { Order, OrderTab } from '@sa-ecommerce/api';
import { customerApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 10;
/** The API's largest page for this list. */
const MAX = 50;
const TABS: OrderTab[] = ['to_pay', 'to_ship', 'to_receive', 'completed', 'cancelled'];

/** Tabs of orders still going, and their statuses. */
const ACTIVE: Partial<Record<OrderTab, Order['status'][]>> = {
	to_pay: ['PENDING_PAYMENT'],
	to_ship: ['PAID', 'PROCESSING'],
	to_receive: ['SHIPPED', 'DELIVERED']
};

/**
 * Newest first, under a status tab (?tab=) and a search (?q=). "Load more"
 * asks for ?page=n, which shows the first n pages at once, so a reload or a
 * shared link shows the same list. Without a tab, every order still going is
 * included, however old: the page puts those first.
 */
export const load: PageServerLoad = async (event) => {
	event.setHeaders({ 'cache-control': 'private, no-store' });
	const params = event.url.searchParams;
	const rawTab = params.get('tab') ?? '';
	const tab = TABS.find((t) => t === rawTab);
	if (rawTab && !tab) {
		params.delete('tab');
		redirect(303, `${event.url.pathname}${params.size ? `?${params}` : ''}`);
	}
	const q = (params.get('q') ?? '').trim().slice(0, 100);
	const page = Math.max(1, Number(params.get('page')) || 1);
	const limit = Math.min(MAX, page * PAGE_SIZE);
	const api = customerApi(event).orders;
	const { list, pagination, counts } = await api.mine({
		page: 1,
		limit,
		tab,
		q
	});
	const older = tab
		? []
		: await Promise.all(
				Object.entries(ACTIVE)
					.filter(
						([t, s]) => list.filter((o) => s.includes(o.status)).length < counts[t as OrderTab]
					)
					.map(([t]) => api.mine({ limit: MAX, tab: t as OrderTab, q }))
			);
	const shown = new Set(list.map((o) => o.order_no));
	return {
		orders: [...list, ...older.flatMap((r) => r.list).filter((o) => !shown.has(o.order_no))],
		counts,
		tab: tab ?? null,
		q,
		page,
		hasMore: pagination.has_more && limit < MAX
	};
};
