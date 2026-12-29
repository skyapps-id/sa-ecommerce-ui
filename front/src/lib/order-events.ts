/** How often to look anyway while the event stream is down. */
export const FALLBACK_MS = 30_000;

/**
 * Calls onchange whenever the order may have changed: on every event from the
 * server, and each time the stream (re)opens, for what happened before it did.
 *
 * Hidden tabs hold no stream: browsers allow only six connections per site
 * over HTTP/1.1, so a few forgotten tabs would block the store. Coming back
 * opens it again, which looks at once.
 */
export function watchOrder(orderNo: string, onchange: () => void): () => void {
	const url = `/api/orders/${encodeURIComponent(orderNo)}/events`;
	let source: EventSource | null = null;

	function close() {
		source?.close();
		source = null;
	}
	function sync() {
		if (document.visibilityState !== 'visible') return close();
		if (source) return;
		source = new EventSource(url);
		source.addEventListener('open', onchange);
		source.addEventListener('change', onchange);
	}

	const timer = setInterval(() => {
		if (document.visibilityState !== 'visible' || source?.readyState === EventSource.OPEN) return;
		onchange();
		// The browser retries a dropped stream by itself, but gives up on an error answer.
		if (source?.readyState === EventSource.CLOSED) {
			close();
			sync();
		}
	}, FALLBACK_MS);
	document.addEventListener('visibilitychange', sync);
	sync();

	return () => {
		clearInterval(timer);
		document.removeEventListener('visibilitychange', sync);
		close();
	};
}
