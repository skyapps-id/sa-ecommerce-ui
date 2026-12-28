import type { Category } from '@sa-ecommerce/api';

export interface CategoryOption {
	id: string;
	/** Full path such as "Fashion › Kaos", so nested categories are unambiguous. */
	label: string;
	isActive: boolean;
}

/** Categories as select options, sorted by path. Unknown parents end the path. */
export function categoryOptions(categories: Category[]): CategoryOption[] {
	const byId = new Map(categories.map((c) => [c.id, c]));
	const path = (c: Category): string[] => {
		const names = [c.name];
		const seen = new Set([c.id]);
		let parent = c.parent_id ? byId.get(c.parent_id) : undefined;
		while (parent && !seen.has(parent.id)) {
			names.unshift(parent.name);
			seen.add(parent.id);
			parent = parent.parent_id ? byId.get(parent.parent_id) : undefined;
		}
		return names;
	};
	return categories
		.map((c) => ({ id: c.id, label: path(c).join(' › '), isActive: c.is_active }))
		.sort((a, b) => a.label.localeCompare(b.label, 'id'));
}
