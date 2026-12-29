import { describe, expect, it } from 'vitest';
import { ApiError, createApi, errorMessage, fieldErrors } from './index';

function fakeFetch(status: number, body: unknown, seen?: string[]): typeof fetch {
	return (async (input: RequestInfo | URL) => {
		seen?.push(String(input));
		return new Response(JSON.stringify(body), { status });
	}) as typeof fetch;
}

describe('createApi', () => {
	it('unwraps the data envelope and builds the query string', async () => {
		const seen: string[] = [];
		const body = { data: { list: [], pagination: { page: 2, limit: 5, has_more: false } } };
		const api = createApi({ baseUrl: 'http://api/', fetch: fakeFetch(200, body, seen) });

		const out = await api.categories.list({ page: 2, limit: 5, search: '' });

		expect(out.pagination.page).toBe(2);
		expect(seen[0]).toBe('http://api/v1/categories?page=2&limit=5');
	});

	it('turns the error envelope into an ApiError shown in either language', async () => {
		const body = {
			error: { code: 'CATEGORY_SLUG_TAKEN', message: 'taken', details: { slug: 'taken' } }
		};
		const api = createApi({ baseUrl: 'http://api', fetch: fakeFetch(409, body) });

		const err = await api.admin.categories.create({ name: 'Baju' }).catch((e) => e);

		expect(err).toBeInstanceOf(ApiError);
		expect(err.status).toBe(409);
		expect(err.code).toBe('CATEGORY_SLUG_TAKEN');
		expect(errorMessage(err)).toBe('Slug kategori sudah dipakai.');
		expect(errorMessage(err, 'en')).toBe('This category slug is already used.');
		expect(errorMessage(new Error('x'), 'en')).toBe('Something went wrong.');
		expect(err.details).toEqual({ slug: 'taken' });
	});

	it('sends the cart token only on cart calls that have one', async () => {
		const sent: (Headers | Record<string, string>)[] = [];
		const capture = (async (_: RequestInfo | URL, init?: RequestInit) => {
			sent.push(init?.headers as Record<string, string>);
			return new Response(JSON.stringify({ data: { items: [] } }), { status: 200 });
		}) as typeof fetch;
		const api = createApi({ baseUrl: 'http://api', fetch: capture, getToken: () => 'sess' });

		await api.carts.current('cart-token', 'en');
		await api.carts.current(null);

		expect(sent[0]).toMatchObject({ 'X-Cart-Token': 'cart-token', Authorization: 'Bearer sess' });
		expect(sent[1]).not.toHaveProperty('X-Cart-Token');
	});

	it('reports a network failure as NETWORK_ERROR', async () => {
		const failing = (async () => {
			throw new TypeError('fetch failed');
		}) as typeof fetch;
		const api = createApi({ baseUrl: 'http://api', fetch: failing });

		const err = await api.products.getBySlug('x').catch((e) => e);

		expect(err.code).toBe('NETWORK_ERROR');
		expect(err.status).toBe(0);
	});

	it('sends the storefront locale', async () => {
		const urls: string[] = [];
		const recording = (async (url: string) => {
			urls.push(url);
			return new Response(JSON.stringify({ data: {} }), { status: 200 });
		}) as unknown as typeof fetch;
		const api = createApi({ baseUrl: 'http://api', fetch: recording });

		await api.products.getBySlug('plain-tee', 'en');
		await api.categories.getBySlug('kaos');
		await api.products.list({ locale: 'en', q: 'tee' });

		expect(urls).toEqual([
			'http://api/v1/products/slug/plain-tee?locale=en',
			'http://api/v1/categories/slug/kaos',
			'http://api/v1/products?locale=en&q=tee'
		]);
	});

	it('sends uploads as multipart without a JSON content type', async () => {
		let seen: RequestInit | undefined;
		const capture = (async (_input: RequestInfo | URL, init?: RequestInit) => {
			seen = init;
			return new Response(JSON.stringify({ data: { url: 'http://cdn/a.png' } }), { status: 201 });
		}) as typeof fetch;
		const api = createApi({ baseUrl: 'http://api', fetch: capture });

		const out = await api.admin.uploads.image(new Blob(['x'], { type: 'image/png' }));

		expect(out.url).toBe('http://cdn/a.png');
		expect(seen?.body).toBeInstanceOf(FormData);
		expect((seen?.headers as Record<string, string>)['Content-Type']).toBeUndefined();
	});

	it('routes admin calls under /v1/admin', async () => {
		const seen: string[] = [];
		const api = createApi({ baseUrl: 'http://api', fetch: fakeFetch(200, { data: {} }, seen) });

		await api.admin.inventory.quickAdjust('v1', { reason: 'found', qty: '2', unit_cost: '5000' });
		await api.admin.stockDocs.opnames.count('o1', { remove: ['l1'] });
		await api.admin.inventory.stock({ warehouse_id: 'w1', expiring: true });
		await api.admin.inventory.stock({ warehouse_id: [], level: ['low', 'out'] });
		await api.products.list({ category: 'kaos', sort: 'price_asc' });

		expect(seen).toEqual([
			'http://api/v1/admin/variants/v1/stock-adjustments',
			'http://api/v1/admin/stock-opnames/o1/counts',
			'http://api/v1/admin/stock?warehouse_id=w1&expiring=true',
			'http://api/v1/admin/stock?level=low%2Cout',
			'http://api/v1/products?category=kaos&sort=price_asc'
		]);
	});

	it('exposes field errors by server path', () => {
		const err = new ApiError(400, 'VALIDATION_FAILED', 'x', { 'variants[0].sku': 'taken' });
		expect(fieldErrors(err)['variants[0].sku']).toBe('taken');
		expect(fieldErrors(new Error('x'))).toEqual({});
	});

	it('sends cookies and extra headers, and reports UNAUTHORIZED', async () => {
		let init: RequestInit | undefined;
		const capturing = (async (_url: string, i: RequestInit) => {
			init = i;
			return new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'x' } }), {
				status: 401
			});
		}) as unknown as typeof fetch;
		let signedOut = 0;
		const api = createApi({
			baseUrl: 'http://api',
			fetch: capturing,
			credentials: 'include',
			headers: { 'X-Forwarded-For': '203.0.113.7' },
			onUnauthorized: () => signedOut++
		});

		const err = await api.admin.auth.me().catch((e) => e);

		expect(init?.credentials).toBe('include');
		expect((init?.headers as Record<string, string>)['X-Forwarded-For']).toBe('203.0.113.7');
		expect(err.code).toBe('UNAUTHORIZED');
		expect(signedOut).toBe(1);
	});

	it('passes the customer token as a bearer token', async () => {
		let init: RequestInit | undefined;
		const capturing = (async (_url: string, i: RequestInit) => {
			init = i;
			return new Response(JSON.stringify({ data: { list: [] } }), { status: 200 });
		}) as unknown as typeof fetch;
		const api = createApi({ baseUrl: 'http://api', fetch: capturing, getToken: () => 'tok' });

		await api.account.addresses.list();

		expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
	});
});
