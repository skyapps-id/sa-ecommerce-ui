import { customerStream } from '#lib/server/api.js';
import { orderToken } from '#lib/server/orders.js';
import type { RequestHandler } from './$types';

/**
 * An order's change events (server RFC 0004 §4), passed on from the API: only
 * this server knows the session and the guest's order token.
 */
export const GET: RequestHandler = async (event) => {
	const { params, cookies, request } = event;
	const token = orderToken(cookies, params.no);
	let res: Response;
	try {
		res = await customerStream(event, `/v1/orders/${encodeURIComponent(params.no)}/events`, {
			headers: token ? { 'X-Order-Token': token } : undefined,
			signal: request.signal
		});
	} catch {
		return new Response(null, { status: 502 });
	}
	if (!res.ok || !res.body) {
		await res.body?.cancel();
		return new Response(null, { status: res.ok ? 502 : res.status });
	}
	return new Response(res.body, {
		headers: {
			'content-type': 'text/event-stream',
			'cache-control': 'private, no-store',
			'x-accel-buffering': 'no'
		}
	});
};
