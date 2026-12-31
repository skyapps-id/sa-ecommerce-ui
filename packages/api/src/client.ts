import { ApiError } from './errors';

export interface ClientOptions {
	baseUrl: string;
	/** SvelteKit's load fetch on the server, window.fetch in the browser. */
	fetch?: typeof fetch;
	/** Bearer token for authenticated requests. */
	getToken?: () => string | null | undefined;
	/** 'include' sends cookies cross-origin: the admin session (server RFC 0006 S3). */
	credentials?: RequestCredentials;
	/** Extra headers on every request, e.g. X-Forwarded-For from the front server. */
	headers?: Record<string, string>;
	/** Headers that can change between calls, e.g. the branch chosen in the dashboard. */
	getHeaders?: () => Record<string, string>;
	/** Called on 401 UNAUTHORIZED before the error is thrown, e.g. to show the login page. */
	onUnauthorized?: () => void;
	timeoutMs?: number;
}

export interface RequestInit {
	method?: string;
	body?: unknown;
	query?: object;
	/** Headers for this call only, e.g. X-Cart-Token. */
	headers?: Record<string, string>;
	/** For a call that takes longer than most, such as an import. */
	timeoutMs?: number;
}

export type Request = <T>(path: string, init?: RequestInit) => Promise<T>;

export function qs(params?: object): string {
	if (!params) return '';
	const sp = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) {
		// A list becomes a,b; an empty one is left out.
		if (v !== undefined && v !== null && String(v) !== '') sp.set(k, String(v));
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
		const headers: Record<string, string> = {
			...opts.headers,
			...opts.getHeaders?.(),
			...init?.headers,
			Accept: 'application/json'
		};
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
				credentials: opts.credentials,
				signal: AbortSignal.timeout(init?.timeoutMs ?? timeoutMs)
			});
		} catch {
			throw new ApiError(0, 'NETWORK_ERROR', 'network error');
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
			if (code === 'UNAUTHORIZED') opts.onUnauthorized?.();
			// message is the server's English text, for logs; show errorMessage(e, locale).
			throw new ApiError(res.status, code, e.message ?? code, e.details);
		}
		return (json as { data: T })?.data;
	};
}
