import type { branchesId } from './branches.id';

export const branchesEn: typeof branchesId = {
	title: 'Branches',
	description:
		'Each branch ships orders from its online warehouse, with its own address and store couriers.',
	branch: 'Branch',
	all: 'All branches',
	pick: 'Choose a branch',
	pickHelp: 'Lists and reports follow this choice.',
	several: 'Several branches',
	company: 'Company',
	shared: 'All branches (company owned)',

	add: 'Add branch',
	edit: (name: string) => `Edit ${name}`,
	newTitle: 'New Branch',
	editTitle: 'Edit Branch',
	name: 'Name',
	namePlaceholder: 'E.g. Jakarta Branch',
	code: 'Code',
	city: 'City',
	cityHelp:
		'Shown under products as where they ship from. Empty: the city of the shipping address.',
	phone: 'Phone',
	hq: 'Head office',
	saved: 'Branch saved.',
	created: 'Branch created. Add its address and warehouse, then activate it.',
	opened: (name: string) => `${name} is active. Shoppers can now buy its products.`,
	closed: (name: string) => `${name} was deactivated.`,

	address: 'Shipping address',
	noAddress: 'Not set yet',
	noPin: 'Address set, map pin missing',
	warehouse: 'Online warehouse',
	noWarehouse: 'No warehouse yet',
	shipping: 'Shipping settings',
	setAddress: 'Add address',
	setWarehouse: 'Add warehouse',
	activate: 'Activate',
	deactivate: 'Deactivate',
	notReady: 'First add an address, a map pin and an online warehouse.',
	closeTitle: (name: string) => `Deactivate ${name}?`,
	closeBody:
		'Shoppers can no longer buy the products of this branch. A branch with stock, unfinished orders or open driver trips cannot be deactivated.',

	userTitle: 'Branch access',
	userAll: 'All branches',
	userAllHelp: 'Including products, promotions, accounting and settings.',
	userSome: 'Some branches',
	userSomeHelp: 'Only orders, stock, purchases and cash of the chosen branches.',
	userNone: 'Choose at least one branch.',

	warehouseLocked: 'A warehouse with stock movements cannot move to another branch.',
	cashHelp: 'Cash belongs to one branch. Bank accounts can be shared.',
	txFor: 'For branch',
	txForHelp: 'Decides which branch’s income statement it goes to.',
	shippingTitle: 'Branch Shipping',
	shippingOf: (name: string) => `Shipping of ${name}`,
	shippingHelp: 'The shipping address, store courier and store pick-up.',
	perBranch: 'The shipping address, store courier and store pick-up are set for each branch.',
	openBranches: 'Open Branches',

	bill: 'Paid Together',
	billHelp: 'One checkout, one payment, shipped from different branches.',
	billTotal: 'Bill total',
	cancelSiblings: (nos: string) =>
		`It shares one unpaid bill with ${nos}. That order is cancelled too.`,
	cancelKeeps: (nos: string) =>
		`Order ${nos} from the same checkout goes on, and keeps its promotion discount.`,

	reportWide: 'This page always covers the whole company, whichever branch is chosen.',
	profitOf: 'Branch',
	profitTitle: 'Profit per Branch',
	profitHelp: 'All rows add up to the combined figures.'
};
