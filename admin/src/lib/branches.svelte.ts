import { createQuery } from '@tanstack/svelte-query';
import { api } from '@sa-ecommerce/ui/api.js';
import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
import { session } from '#lib/session.svelte.js';

/**
 * The branches the user reaches, the head office first. With one, nothing
 * about branches shows outside the Branches page. Call it while a component
 * is set up.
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
		get many() {
			return list.length > 1;
		},
		/** Lists mix branches: say which one each row belongs to. */
		get mixed() {
			return list.length > 1 && !branch.id;
		},
		/** A warehouse, with its branch where several are listed. */
		place(w: { name: string; branch: string }, always = false) {
			return w.branch && list.length > 1 && (always || !branch.id)
				? `${w.name} · ${w.branch}`
				: w.name;
		},
		/** Where new work goes when nobody says otherwise; the server's own rule. */
		get current() {
			return branch.id || list[0]?.id || '';
		}
	};
}
