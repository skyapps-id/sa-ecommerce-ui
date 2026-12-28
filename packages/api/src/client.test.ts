import { describe, expect, it } from 'vitest';
import { ApiError, createApi } from './index';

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

	it('turns the error envelope into an ApiError with an Indonesian message', async () => {
		const body = {
			error: { code: 'CATEGORY_SLUG_TAKEN', message: 'taken', details: { slug: 'taken' } }
		};
		const api = createApi({ baseUrl: 'http://api', fetch: fakeFetch(409, body) });

		const err = await api.categories.create({ name: 'Baju' }).catch((e) => e);

		expect(err).toBeInstanceOf(ApiError);
		expect(err.status).toBe(409);
		expect(err.code).toBe('CATEGORY_SLUG_TAKEN');
		expect(err.message).toBe('Slug kategori sudah dipakai.');
		expect(err.details).toEqual({ slug: 'taken' });
	});

	it('reports a network failure as NETWORK_ERROR', async () => {
		const failing = (async () => {
			throw new TypeError('fetch failed');
		}) as typeof fetch;
		const api = createApi({ baseUrl: 'http://api', fetch: failing });

		const err = await api.categories.get('x').catch((e) => e);

		expect(err.code).toBe('NETWORK_ERROR');
		expect(err.status).toBe(0);
	});
});
