import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
import type { Trip } from '@sa-ecommerce/api';
import { api } from './api';

/** The way of an open trip; asked again as its stops and the driver move on. */
export const tripRouteQuery = (trip: () => Trip | undefined) =>
	createQuery(() => {
		const x = trip();
		const open = x?.status === 'assigned' || x?.status === 'on_road';
		return {
			queryKey: [
				'trips',
				'route',
				x?.id,
				x?.status,
				x?.stops.map((s) => s.status + (s.order.address?.latitude ?? '')).join()
			],
			queryFn: () => api.admin.delivery.route(x!.id),
			enabled: open,
			placeholderData: open ? keepPreviousData : undefined,
			refetchInterval: x?.status === 'on_road' ? 10_000 : (false as const)
		};
	});
