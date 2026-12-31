import type { dataId } from './data.id';

export const dataEn: typeof dataId = {
	tab: 'Backup & Reset',
	description: 'Back up the store’s data, or delete it to start over. Owner only.',
	off: 'Backups are off. Set BACKUP_DIR on the server, then restart it.',

	backupTitle: 'Data Backup',
	backupHelp: 'One file with the whole database and the store’s images.',
	daily: (n: number) =>
		`Automatic backup every day at 02:00 WIB. The latest ${n} are kept, plus one a month for a year.`,
	dailyOff: 'Daily backups are off on the server. Make your own regularly.',
	make: 'Create backup',
	copyAway:
		'Backups are stored on this server. Download them and keep a copy somewhere safe: they hold all customer data, unencrypted.',
	copies: {
		none: 'No copies are kept elsewhere yet.',
		setUp: 'Set up file storage',
		running: (name: string) => `Copying to ${name}…`,
		ok: (name: string, at: string) => `Copied to ${name} automatically. Last checked ${at}.`,
		failed: (name: string) => `Copying to ${name} failed. It is tried again within 10 minutes.`,
		has: (name: string) => `A copy is in ${name}`
	},
	encrypted: 'They hold all customer data, unencrypted. Guard access to these files.',
	file: 'File',
	made: 'Created',
	kind: 'Type',
	size: 'Size',
	kinds: {
		daily: 'Daily',
		manual: 'Manual',
		'pre-wipe': 'Before deleting data',
		'pre-restore': 'Before a restore'
	},
	none: 'No backups yet.',
	download: (name: string) => `Download ${name}`,
	remove: (name: string) => `Delete ${name}`,
	removeTitle: 'Delete this backup?',
	removeBody: (name: string) => `${name} is deleted from the server and cannot be brought back.`,
	removeCopy: 'Its copy in the cloud is deleted too.',
	removed: 'Backup deleted.',
	restoreTitle: 'Restoring a backup',
	restoreHelp:
		'A restore replaces everything in the store, so it only works from the server’s terminal. Stop the API server first, then run:',

	running: {
		backup: 'Creating a backup…',
		delete: 'Deleting data…',
		copy: 'Copying files…'
	},
	runningPurge: 'The store cannot take orders until this is done.',
	backupDone: 'Backup created.',
	backupFailed: 'The backup failed.',
	purgeDone: 'The data has been deleted.',
	purgeDoneHelp: (file: string) => `Backup from before the deletion: ${file}`,
	purgeFailed: 'The deletion failed. Nothing was deleted.',

	resetTitle: 'Reset Data',
	resetHelp: 'A backup is always made first. If it fails, nothing is deleted.',
	deleted: 'Deleted',
	kept: 'Kept',
	scopes: {
		transactions: {
			title: 'Delete All Transactions',
			help: 'For after a trial run, before the store starts selling.',
			deleted:
				'Orders, payments, purchases, stock movements, cash, journals, closings, reviews, points and carts.',
			kept: 'Products, categories, suppliers, customers, promotions, drivers, users and all settings.',
			action: 'Delete transactions'
		},
		all: {
			title: 'Empty the Store',
			help: 'The store goes back to how it was when first installed.',
			deleted:
				'All transactions, products, customers, suppliers, images, store settings, provider keys, the audit log, and users other than Owners.',
			kept: 'Owner accounts, region data, built-in accounts and units, document number formats, and files in the cloud.',
			action: 'Empty the store'
		}
	},

	willDelete: 'What will be deleted',
	nothing: 'There are no transactions yet.',
	counts: {
		orders: 'Orders',
		purchases: 'Purchases',
		stock_documents: 'Stock documents',
		stock_movements: 'Stock movements',
		cash_entries: 'Cash entries',
		journals: 'Journals',
		delivery_trips: 'Delivery trips',
		reviews: 'Reviews',
		products: 'Products',
		customers: 'Customers',
		suppliers: 'Suppliers',
		promotions: 'Promotions & flash sales'
	},
	warnings: 'Check these first',
	openOrders: (n: string) => `${n} paid orders are not finished yet.`,
	payable: (v: string) => `${v} owed to suppliers disappears from the records.`,
	clearing: (v: string) =>
		`${v} not yet paid out by the payment gateway disappears from the records.`,

	keepStock: 'Carry over current stock',
	keepStockHelp: (v: string) => `Worth ${v}, as opening stock. When off, stock becomes zero.`,
	keepCash: 'Carry over cash & bank balances',
	keepCashHelp: 'As opening balances. When off, balances become zero.',
	resetNumbers: 'Restart document numbers',
	resetNumbersHelp: 'When off, numbers continue from the last one.',
	bookkeeping: 'Bookkeeping starts over today.',

	password: 'Your password',
	storeName: (name: string) => `Type the store name: ${name}`,
	wrongPassword: 'Incorrect password.',
	wrongName: 'The store name does not match.'
};
