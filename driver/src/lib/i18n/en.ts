import type { Messages } from './id';

export const en: Messages = {
	title: 'Driver App',
	subtitle: 'Sign in with the driver account from your store.',
	notDriver: 'This is not a driver account',
	notDriverText: 'Ask the store to add this account under Store Drivers, or use another account.',
	otherAccount: 'Use another account',
	nav: { label: 'Main menu', home: 'Home', history: 'History', account: 'Account' },
	home: {
		today: 'Today',
		arrived: 'Delivered',
		left: 'Still to deliver'
	},
	way: {
		minutes: (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`,
		fromYou: (distance) => `${distance} from you, without traffic`,
		fromStore: (distance) => `${distance} from the store, without traffic`,
		whole: (distance, minutes) => `${distance} in all, about ${minutes} min`
	},
	trip: {
		stops: 'Stops',
		later: 'After This',
		note: 'Note from the store',
		details: 'Details',
		noPin: 'No map pin yet',
		toCollect: 'Still to collect',
		held: 'Cash in hand',
		allVisited: 'Every stop was visited',
		bringBack: (n) => `Bring ${n} failed ${n === 1 ? 'order' : 'orders'} back to the store.`,
		demo: 'Demo mode: the position is made up, not from GPS.'
	},
	history: {
		title: 'History',
		trips: 'Finished Trips',
		empty: 'No finished trips yet',
		emptyHelp: 'Trips you finish are kept here.',
		more: 'Load more'
	},
	account: {
		title: 'Account',
		settings: 'Settings',
		dark: 'Dark theme',
		vehicle: { motorcycle: 'Motorcycle', car: 'Car', van: 'Van' }
	}
};
