import { apiIn } from '@sa-ecommerce/ui/api.js';
import { session } from './session.svelte';

/**
 * The branch filter of one page; '' is every branch the user reaches. The
 * server keeps out what they may not see (RFC 0027 §6).
 */
export class BranchFilter {
	#picked = $state('');

	/** asked is the branch the address names. */
	constructor(asked?: string | null) {
		this.#picked = asked ?? '';
	}

	set(id: string) {
		this.#picked = id;
	}

	get id(): string {
		const admin = session.admin;
		const reached = !!admin && (admin.all_branches || admin.branch_ids.includes(this.#picked));
		return reached ? this.#picked : '';
	}

	/** Ends a link that already has a query, so the next page shows the same branch. */
	get link(): string {
		return this.id && `&branch=${this.id}`;
	}

	/** The same for a link without one; a new document starts at that branch. */
	get query(): string {
		return this.id && `?branch=${this.id}`;
	}

	/** The API, answering for this branch. */
	get api() {
		return apiIn(this.id);
	}
}
