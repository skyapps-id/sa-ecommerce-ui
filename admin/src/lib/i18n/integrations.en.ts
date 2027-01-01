import type { integrationsId } from './integrations.id';

export const integrationsEn: typeof integrationsId = {
	paymentDescription: "Set up providers, methods and where shoppers' money goes.",
	paymentTitle: 'Payment Providers',
	paymentHelp: "Connect the store's payment gateway accounts. More than one is fine.",
	shippingTitle: 'Shipping Providers',
	shippingHelp: "Connect the store's courier accounts. More than one is fine.",
	connected: 'Connected',
	notConnected: 'Not set up',
	unreadable: 'Needs its keys again',
	builtIn: 'Built in',
	sandboxPayment: 'A test page on this server. No real money moves.',
	sandboxShipping: 'Simulated couriers and rates. Nothing is really shipped.',
	unused: 'Not in use',
	usedFor: 'Used for',
	fromEnv: "Keys from the server's .env file",
	keysUpdated: (at: string) => `Keys changed ${at}`,
	setUp: 'Set up',
	connect: 'Connect',
	secretMissing:
		'Keys cannot be saved from here yet. Set SETTINGS_SECRET on the server first (at least 32 random characters), then restart it.',
	unreadableHelp:
		'The saved keys cannot be opened because SETTINGS_SECRET on the server changed. Fill them in again.',

	dialogTitle: (name: string) => `Set Up ${name}`,
	dialogHelp: 'Keys are stored encrypted and never shown again.',
	fields: {
		region: 'Region',
		account_id: 'Account ID',
		endpoint: 'Endpoint',
		access_key_id: 'Access key ID',
		secret_access_key: 'Secret access key',
		image_bucket: 'Image bucket',
		image_url: 'Public image address',
		backup_bucket: 'Backup bucket',
		mode: 'Mode',
		client_id: 'Client ID',
		secret_key: 'Secret key',
		api_key: 'API key',
		collection: 'Parcel handover',
		webhook_header: 'Webhook header name',
		webhook_secret: 'Webhook secret',
		payment: 'Pay for pick-ups with',
		pin: 'Balance PIN'
	},
	options: {
		sandbox: 'Test (sandbox)',
		production: 'Production',
		pickup: 'Courier collects',
		drop_off: 'Bring to the agent',
		credit: 'Balance',
		cash: 'Cash to the courier'
	},
	hints: {
		region: 'The region of the bucket, such as ap-southeast-3.',
		endpoint: 'The S3 API address without a bucket, such as https://s3.example.com.',
		image_bucket: 'For product images, banners and the logo.',
		image_url:
			'Such as https://img.yourstore.com. Leave empty for a private bucket: the store’s server then passes images on.',
		backup_bucket: 'Must be private, and not the image bucket.',
		pin: 'Only if your account uses a PIN.',
		webhook_header: 'The same as "signature key" in the Biteship dashboard.',
		webhook_secret: 'The same as "signature secret" in the Biteship dashboard.',
		mode: 'Sandbox and production have different keys.'
	},
	saved: (hint: string) => `Saved ${hint}`,
	keep: 'Leave empty to keep it.',
	refill: 'Fill in again: this is another account.',
	optional: 'optional',
	generate: 'Generate',
	webhookUrl: 'Webhook URL',
	webhookHelp: (name: string) =>
		`Paste it in the ${name} dashboard so order statuses update by themselves.`,
	webhookLocal:
		'This address only opens on this computer. Set PUBLIC_API_URL on the server to a public address so the provider can reach it.',
	copy: 'Copy',
	copied: 'Copied.',
	test: 'Test connection',
	testing: 'Contacting…',
	testOk: 'The keys were accepted.',
	testRefused: (reason: string) => `Refused: ${reason}`,
	testNoAnswer: 'No clear answer. Please try again shortly.',
	savedToast: (name: string) => `${name} is saved and in use.`,
	disconnect: 'Disconnect',
	disconnectTitle: (name: string) => `Disconnect ${name}?`,
	disconnectBody:
		"Its keys are deleted. News about this provider's earlier payments and parcels will no longer be accepted.",
	disconnected: (name: string) => `${name} is disconnected.`,
	errors: {
		required: 'Required.',
		chars: 'No spaces or special characters.',
		tooLong: 'Too long.',
		reasons: {
			'must be a https url': 'Must be a full address starting with https://.',
			'not in the right form': 'This is not in the right format.',
			'not a bucket name': 'Not a valid bucket name.',
			'must be another bucket': 'Must not be the image bucket: anyone can read that one.'
		}
	},

	off: 'Not offered',
	routesSaved: 'Saved and in effect.',
	noneConnected: 'Connect a provider first.',

	transfer: {
		title: 'Bank Transfer',
		help: 'Shoppers send the money straight to your account, without a payment gateway. You check that it arrived.',
		on: 'Accept bank transfers',
		onHelp: 'A 3-digit unique code comes off each total so it is easy to find on the statement.',
		accounts: 'Receiving accounts',
		accountsHelp: 'With more than one, the shopper chooses.',
		incomplete: 'Fill in its bank, account number and holder first.',
		inactive: 'This account is inactive.',
		none: 'No bank account yet.',
		manage: 'Open Cash & Bank',
		pick: 'Choose at least one account.',
		saved: 'Bank transfers saved.'
	},
	paymentRoutesTitle: 'Payment Methods',
	paymentRoutesHelp:
		'Choose a provider for each kind, then the methods the store shows. Payments already started stay with their provider.',
	where: 'Shoppers choose the method',
	inStore: 'In the store',
	inStoreHelp: 'They pick a method at checkout.',
	hosted: (name: string) => `On the ${name} page`,
	hostedHelp: (name: string) => `Every method active in the ${name} account.`,
	kinds: {
		qris: 'QRIS',
		va: 'Virtual account',
		ewallet: 'E-wallet',
		card: 'Card',
		store: 'Retail outlet'
	},
	activeOnly: (name: string) => `Tick only methods that are active in the ${name} account.`,
	shownInStore: 'The ticked ones show in the store.',
	needMethod: 'Tick at least one method.',
	nothingOn: 'No method is offered. Shoppers cannot check out.',

	shippingRoutesTitle: 'Service Routing',
	shippingRoutesHelp:
		'One provider serves each kind of service. Orders already placed stay with their provider.',
	groups: {
		instant: 'Instant',
		same_day: 'Same day',
		next_day: 'Next day',
		regular: 'Regular',
		cargo: 'Cargo'
	},
	groupHelp: {
		instant: 'Arrives within hours',
		same_day: 'Arrives the same day',
		next_day: 'Arrives tomorrow',
		regular: 'A few days, economy included',
		cargo: 'Heavy and large parcels'
	},
	allCouriers: 'All couriers are offered',
	someCouriers: (n: number) => `${n} couriers chosen`,

	channelsTitle: 'Fees & Accounts'
};
