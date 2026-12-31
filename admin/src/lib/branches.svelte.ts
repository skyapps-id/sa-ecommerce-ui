import { createQuery } from '@tanstack/svelte-query';
import { api } from '@sa-ecommerce/ui/api.js';
import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
import { session } from '#lib/session.svelte.js';

/**
 * The branches the user reaches, the head office first. Call it while a
 * component is set up.
 */
export function useBranches() {
	const q = createQuery(() => ({
		queryKey: ['branches'],
		queryFn: () => api.admin.branches.list(),
		enabled: !!session.admin,
		staleTime: 60_000
	}));
	const list = $derived(q.data ?? []);
	return {
		get q() {
			return q;
		},
		get list() {
			return list;
		},
		/** They are loaded; the dashboard names the branch even while there is only one. */
		get known() {
			return list.length > 0;
		},
		/** A warehouse with its branch. */
		place(w: { name: string; branch: string }) {
			return w.branch ? `${w.name} · ${w.branch}` : w.name;
		},
		/** Where new work goes when nobody says otherwise; the server's own rule. */
		get current() {
			return branch.id || list[0]?.id || '';
		}
	};
}

/** Names the warehouse of a document with its branch, also one of another branch. */
export function useWarehouseNames() {
	const q = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', 'all'],
		queryFn: () => api.admin.inventory.warehouses({ all: true }),
		enabled: !!session.admin,
		staleTime: 60_000
	}));
	return (id: string, name: string) => {
		const branch = q.data?.find((w) => w.id === id)?.branch;
		return branch ? `${name} · ${branch}` : name;
	};
}
