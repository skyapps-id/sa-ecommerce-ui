import { apiIn } from '@sa-ecommerce/ui/api.js';
import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
import { session } from './session.svelte';

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * The branch filter of one page. It starts at the branch chosen at the top of
 * the dashboard and can be changed here alone; '' is every branch the user
 * reaches. The server keeps out what they may not see (RFC 0027 §6).
 */
export class BranchFilter {
	#picked = $state<{ over: string; id: string } | null>(null);

	/** param is what `param` once gave, read back from the address. */
	constructor(param?: string | null) {
		if (param === 'all') this.set('');
		else if (param && UUID.test(param)) this.set(param);
	}

	set(id: string) {
		this.#picked = { over: branch.id, id };
	}

	get id(): string {
		const p = this.#picked;
		// Another choice at the top counts for every page again.
		if (!p || p.over !== branch.id) return branch.id;
		const admin = session.admin;
		const reached = !p.id || (!!admin && (admin.all_branches || admin.branch_ids.includes(p.id)));
		return reached ? p.id : branch.id;
	}

	/** For the address; '' while the page follows the choice at the top. */
	get param(): string {
		return this.id === branch.id ? '' : this.id || 'all';
	}

	/** Ends a link that already has a query, so the next page shows the same branch. */
	get link(): string {
		return this.param && `&branch=${this.param}`;
	}

	/** The API, answering for this branch. */
	get api() {
		return apiIn(this.id);
	}

	/** Live updates only cover the branch at the top: beyond it, look again now and then. */
	get refetchInterval(): number | false {
		return branch.id && this.param ? 30_000 : false;
	}
}
