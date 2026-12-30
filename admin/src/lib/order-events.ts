import type { OrderEvent } from '@sa-ecommerce/api';

/** Changes come in bursts (an order, its payment, its invoice): look once per burst. */
const SETTLE_MS = 400;
/** Older payments are not news: they changed for another reason. */
const NEWS_MS = 2 * 60_000;

/**
 * Follows every order (server RFC 0004 §4): onchange when lists should be read
 * again, onpaid once per order that was just paid.
 *
 * Hidden tabs hold no stream, as browsers allow few connections per site;
 * coming back opens it again, which looks at once.
 */
export function watchOrders(
	url: string,
	handlers: { onchange: () => void; onpaid: (o: OrderEvent) => void }
): () => void {
	let source: EventSource | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const told = new Set<string>();

	function changed() {
		clearTimeout(timer);
		timer = setTimeout(handlers.onchange, SETTLE_MS);
	}
	function close() {
		source?.close();
		source = null;
	}
	function open() {
		if (source || document.hidden) return;
		source = new EventSource(url, { withCredentials: true });
		source.onopen = changed;
		source.addEventListener('resync', changed);
		source.addEventListener('order', (e) => {
			changed();
			const o = JSON.parse(e.data) as OrderEvent;
			if (isNews(o) && !told.has(o.order_no)) {
				told.add(o.order_no);
				handlers.onpaid(o);
			}
		});
	}
	const visible = () => (document.hidden ? close() : open());

	document.addEventListener('visibilitychange', visible);
	open();
	return () => {
		document.removeEventListener('visibilitychange', visible);
		clearTimeout(timer);
		close();
	};
}

/** A new order to pack: just paid, or just placed to be paid at the door. */
export function isNews(
	o: Pick<OrderEvent, 'status' | 'paid_at' | 'created_at'>,
	now = Date.now()
): boolean {
	const at = o.status === 'PAID' ? o.paid_at : o.status === 'CONFIRMED' ? o.created_at : null;
	return !!at && now - Date.parse(at) < NEWS_MS;
}
