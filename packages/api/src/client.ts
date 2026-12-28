import { ApiError, ERROR_MESSAGES } from './errors';

export interface ClientOptions {
	baseUrl: string;
	/** SvelteKit's load fetch on the server, window.fetch in the browser. */
	fetch?: typeof fetch;
	/** Bearer token for authenticated requests. */
	getToken?: () => string | null | undefined;
	timeoutMs?: number;
}

export interface RequestInit {
	method?: string;
	body?: unknown;
	query?: object;
}

export type Request = <T>(path: string, init?: RequestInit) => Promise<T>;

export function qs(params?: object): string {
	if (!params) return '';
	const sp = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) {
		if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
	}
	const s = sp.toString();
	return s ? `?${s}` : '';
}

/** Unwraps {"data": ...} and turns {"error": {...}} into ApiError. */
export function createRequest(opts: ClientOptions): Request {
	const baseUrl = opts.baseUrl.replace(/\/+$/, '');
	const doFetch = opts.fetch ?? fetch;
	const timeoutMs = opts.timeoutMs ?? 15_000;

	return async function request<T>(path: string, init?: RequestInit): Promise<T> {
		const headers: Record<string, string> = { Accept: 'application/json' };
		// FormData sets its own multipart Content-Type with the boundary.
		const isForm = init?.body instanceof FormData;
		if (init?.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
		const token = opts.getToken?.();
		if (token) headers.Authorization = `Bearer ${token}`;

		let res: Response;
		try {
			res = await doFetch(`${baseUrl}${path}${qs(init?.query)}`, {
				method: init?.method ?? 'GET',
				headers,
				body: isForm
					? (init.body as FormData)
					: init?.body !== undefined
						? JSON.stringify(init.body)
						: undefined,
				signal: AbortSignal.timeout(timeoutMs)
			});
		} catch {
			throw new ApiError(0, 'NETWORK_ERROR', ERROR_MESSAGES.NETWORK_ERROR);
		}

		let json: unknown = null;
		try {
			json = await res.json();
		} catch {
			// empty body or not JSON
		}

		if (!res.ok) {
			const e =
				(json as { error?: { code?: string; message?: string; details?: Record<string, string> } })
					?.error ?? {};
			const code = e.code ?? 'INTERNAL_ERROR';
			throw new ApiError(
				res.status,
				code,
				ERROR_MESSAGES[code] ?? e.message ?? ERROR_MESSAGES.INTERNAL_ERROR,
				e.details
			);
		}
		return (json as { data: T })?.data;
	};
}
