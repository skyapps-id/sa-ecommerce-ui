import { customerApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 10;
/** The API's largest page for this list. */
const MAX = 50;

/**
 * Newest first. "Load more" asks for ?page=n, which shows the first n pages
 * at once, so a reload or a shared link shows the same list.
 */
export const load: PageServerLoad = async (event) => {
	event.setHeaders({ 'cache-control': 'private, no-store' });
	const page = Math.max(1, Number(event.url.searchParams.get('page')) || 1);
	const limit = Math.min(MAX, page * PAGE_SIZE);
	const { list, pagination } = await customerApi(event).orders.mine(1, limit);
	return { orders: list, page, hasMore: pagination.has_more && limit < MAX };
};
