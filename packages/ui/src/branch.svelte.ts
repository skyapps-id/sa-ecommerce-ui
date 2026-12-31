import { session } from './session.svelte';

const KEY = 'sa-branch';

/**
 * The branch chosen at the top of the dashboard; '' shows all of them. Every
 * request carries it (server RFC 0027 §6). It is kept in the browser and left
 * out when the user cannot reach it (any more).
 */
class BranchState {
	#chosen = $state(typeof localStorage === 'undefined' ? '' : (localStorage.getItem(KEY) ?? ''));

	get id(): string {
		const admin = session.admin;
		const reached = !!admin && (admin.all_branches || admin.branch_ids.includes(this.#chosen));
		return reached ? this.#chosen : '';
	}

	set(id: string) {
		this.#chosen = id;
		if (id) localStorage.setItem(KEY, id);
		else localStorage.removeItem(KEY);
	}
}

export const branch = new BranchState();
