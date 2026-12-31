import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const A = '01a2cbd2-c9ed-79a8-b63a-36b20c47aef1';
const B = '01a2cbd2-c9ed-79a8-b63a-36b20c47aef2';
const C = '01a2cbd2-c9ed-79a8-b63a-36b20c47aef3';
const top = vi.hoisted(() => ({ id: '' }));
const session = vi.hoisted(() => ({
	admin: null as { all_branches: boolean; branch_ids: string[] } | null
}));
vi.mock('@sa-ecommerce/ui/branch.svelte.js', () => ({ branch: top }));
vi.mock('@sa-ecommerce/ui/api.js', () => ({ apiIn: (id: string) => ({ id }) }));
vi.mock('./session.svelte', () => ({ session }));

import { BranchFilter } from './branch-filter.svelte';

describe('BranchFilter', () => {
	beforeEach(() => {
		top.id = '';
		session.admin = { all_branches: false, branch_ids: [A, B] };
	});
	afterEach(() => (session.admin = null));

	it('follows the choice at the top until it is changed here', () => {
		top.id = A;
		const f = new BranchFilter();
		expect([f.id, f.param, f.link]).toEqual([A, '', '']);
		f.set(B);
		expect([f.id, f.param, f.link]).toEqual([B, B, `&branch=${B}`]);
		expect(f.api).toEqual({ id: B });
		f.set('');
		expect([f.id, f.param]).toEqual(['', 'all']);
		top.id = B;
		expect([f.id, f.param]).toEqual([B, '']);
	});

	it('reads itself back from the address', () => {
		top.id = A;
		expect(new BranchFilter('all').id).toBe('');
		expect(new BranchFilter(B).id).toBe(B);
		expect(new BranchFilter('x').id).toBe(A);
		expect(new BranchFilter(null).id).toBe(A);
	});

	it('leaves out a branch the user does not reach', () => {
		expect(new BranchFilter(C).id).toBe('');
		session.admin = { all_branches: true, branch_ids: [] };
		expect(new BranchFilter(C).id).toBe(C);
	});
});
