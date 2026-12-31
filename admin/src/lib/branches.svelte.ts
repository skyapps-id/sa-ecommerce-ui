import { createQuery } from '@tanstack/svelte-query';
import { api, apiIn } from '@sa-ecommerce/ui/api.js';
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

/**
 * The branch and the warehouse of a form. The branch narrows the warehouses,
 * whatever the dashboard shows at the top, and starts at that choice; the
 * document then belongs to the branch of its warehouse. Call it while a
 * component is set up.
 */
export function useWarehouseChoice(form: {
	get: () => string;
	set: (id: string) => void;
	/** Fills in the usual warehouse; false while a saved document is loaded. */
	fill?: () => boolean;
	/** Where to start; undefined is the branch at the top. */
	start?: () => string | undefined;
	enabled?: () => boolean;
}) {
	const branches = useBranches();
	const q = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', { branch: '' }],
		queryFn: () => apiIn('').admin.inventory.warehouses(),
		enabled: form.enabled?.() ?? true
	}));
	const all = $derived((q.data ?? []).filter((w) => w.is_active || w.id === form.get()));
	// Only counts while no warehouse is chosen: a branch may have none yet.
	let picked = $state('');
	const branchId = $derived(
		all.find((w) => w.id === form.get())?.branch_id || picked || form.start?.() || branches.current
	);
	const list = $derived(all.filter((w) => w.branch_id === branchId));
	const usual = (id: string) => {
		const own = all.filter((w) => w.branch_id === id && w.is_active);
		return (own.find((w) => w.is_online) ?? own[0])?.id ?? '';
	};
	$effect(() => {
		if (q.data && branches.known && !form.get() && (form.fill?.() ?? true)) {
			const id = usual(branchId);
			if (id) form.set(id);
		}
	});
	return {
		get branchId() {
			return branchId;
		},
		set branchId(id: string) {
			picked = id;
			form.set(usual(id));
		},
		/** Forgets the branch picked before; empty the warehouse too. */
		reset() {
			picked = '';
		},
		/** The warehouses of the branch. */
		get list() {
			return list;
		},
		/** The branch has no warehouse to choose. */
		get none() {
			return !!q.data && branches.known && !list.length;
		}
	};
}

/** Names the branch of a document's warehouse, also one of another branch. */
export function useWarehouseBranch() {
	const q = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', 'all'],
		queryFn: () => api.admin.inventory.warehouses({ all: true }),
		enabled: !!session.admin,
		staleTime: 60_000
	}));
	return (id: string) => q.data?.find((w) => w.id === id)?.branch ?? '';
}
