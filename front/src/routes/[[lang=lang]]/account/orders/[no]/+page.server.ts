import { loadOrder, orderActions } from '#lib/server/order-page.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => loadOrder(event);

export const actions: Actions = orderActions;
