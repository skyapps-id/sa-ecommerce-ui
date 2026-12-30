import { parseOpenGroups, type NavGroup } from './nav';

// A new group needs a new key: a stored list from before it would keep it shut.
const KEY = 'admin-nav-groups-2';

type Label = NavGroup['label'];

class SidebarState {
	#open = $state<Label[]>(
		parseOpenGroups(typeof window === 'undefined' ? null : localStorage.getItem(KEY))
	);

	isOpen(label: Label): boolean {
		return this.#open.includes(label);
	}

	toggle(label: Label) {
		this.#save(this.isOpen(label) ? this.#open.filter((l) => l !== label) : [...this.#open, label]);
	}

	open(label: Label) {
		if (!this.isOpen(label)) this.#save([...this.#open, label]);
	}

	#save(open: Label[]) {
		this.#open = open;
		localStorage.setItem(KEY, JSON.stringify(open));
	}
}

/** Which menu groups are open; kept in the browser, shared by desktop and mobile. */
export const sidebar = new SidebarState();
