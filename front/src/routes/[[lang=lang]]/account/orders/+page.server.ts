import { redirect } from '@sveltejs/kit';
import type { OrderTab } from '@sa-ecommerce/api';
import { customerApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 10;
/** The API's largest page for this list. */
const MAX = 50;
const TABS: OrderTab[] = ['to_pay', 'to_ship', 'to_receive', 'completed', 'cancelled'];

/**
 * Newest first, under a status tab (?tab=) and a search (?q=). "Load more"
 * asks for ?page=n, which shows the first n pages at once, so a reload or a
 * shared link shows the same list.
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
	return {
		orders: list,
		counts,
		tab: tab ?? null,
		q,
		page,
		hasMore: pagination.has_more && limit < MAX
	};
};
