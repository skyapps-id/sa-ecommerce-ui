import type { Request } from './client';
import type {
	ArriveInput,
	DoorPayment,
	Driver,
	DriverCandidate,
	DriverInput,
	DriverSummary,
	FailStopInput,
	ListResult,
	NewDriverInput,
	PositionInput,
	ReadyOrders,
	Trip,
	TripDepositInput,
	TripInput,
	TripListQuery,
	TripRoute
} from './types';

const enc = encodeURIComponent;

/**
 * The store's own deliveries (server RFC 0023): the office plans trips, a
 * driver works through their own on a phone.
 */
export function adminDeliveryApi(request: Request) {
	const trip = (id: string, action = '') => `/v1/admin/delivery-trips/${enc(id)}${action}`;
	const post = <T = Trip>(path: string, body?: unknown) =>
		request<T>(path, { method: 'POST', body });
	const stop = (id: string, stopId: string, action: string) =>
		trip(id, `/stops/${enc(stopId)}/${action}`);
	return {
		drivers: {
			list: () => request<Driver[]>('/v1/admin/drivers'),
			/** Users whose role may drive and who are no drivers yet. */
			candidates: () => request<DriverCandidate[]>('/v1/admin/drivers/candidates'),
			create: (input: NewDriverInput) => post<Driver>('/v1/admin/drivers', input),
			update: (id: string, input: DriverInput) =>
				request<Driver>(`/v1/admin/drivers/${enc(id)}`, { method: 'PUT', body: input })
		},
		list: (q: TripListQuery = {}) =>
			request<ListResult<Trip>>('/v1/admin/delivery-trips', {
				query: { ...q, q: q.q || undefined, cash_held: q.cash_held ? 'true' : undefined }
			}),
		/** The signed-in driver's own trips. */
		mine: (q: Pick<TripListQuery, 'status' | 'page' | 'limit'> = {}) =>
			request<ListResult<Trip>>('/v1/admin/my-trips', { query: q }),
		/** What the signed-in driver has left, holds and did in the last seven days. */
		mySummary: () => request<DriverSummary>('/v1/admin/my-trips/summary'),
		/** branch: only what ships from there, for a trip of one of its drivers. */
		readyOrders: (q?: string, branch?: string) =>
			request<ReadyOrders>('/v1/admin/delivery-trips/ready-orders', {
				query: { q: q || undefined },
				headers: branch ? { 'X-Branch-ID': branch } : undefined
			}),
		get: (id: string) => request<Trip>(trip(id)),
		/** The way along the roads past the stops still to visit. */
		route: (id: string) => request<TripRoute>(trip(id, '/route')),
		create: (input: TripInput) => post('/v1/admin/delivery-trips', input),
		/** Only before it starts. */
		update: (id: string, input: TripInput) =>
			request<Trip>(trip(id), { method: 'PUT', body: input }),
		/** One more order at the end; only before it starts, safe to repeat. */
		addOrder: (id: string, orderNo: string) => post(trip(id, '/orders'), { order_no: orderNo }),
		cancel: (id: string) => post(trip(id, '/cancel')),
		/** Its orders become SHIPPED. */
		start: (id: string) => post(trip(id, '/start')),
		finish: (id: string) => post(trip(id, '/finish')),
		/** Marks where the stop is, on this order only. */
		pin: (id: string, stopId: string, input: { latitude: number; longitude: number }) =>
			request<Trip>(stop(id, stopId, 'pin'), { method: 'PUT', body: input }),
		/** The driver goes to this stop now; also tries a failed one again. */
		head: (id: string, stopId: string) => post(stop(id, stopId, 'heading')),
		arrive: (id: string, stopId: string, input: ArriveInput) =>
			post(stop(id, stopId, 'arrive'), input),
		fail: (id: string, stopId: string, input: FailStopInput) =>
			post(stop(id, stopId, 'fail'), input),
		/** The QR the shopper scans; the stop's cod_due becomes "0" once it is paid. */
		qris: (id: string, stopId: string) => post<DoorPayment>(stop(id, stopId, 'qris')),
		position: (id: string, input: PositionInput) =>
			request<{ message: string }>(trip(id, '/position'), { method: 'PUT', body: input }),
		/** Takes over all cash the driver holds; safe to repeat with one client_id. */
		deposit: (id: string, input: TripDepositInput) => post(trip(id, '/deposit'), input)
	};
}
