import type { Messages } from './id';

/** English storefront text; typed by the Indonesian source so no key is missed. */
export const en: Messages = {
	site: {
		tagline: 'Everyday shopping, fast and safe',
		description:
			'Shop hand-picked products online at the best prices, with secure payment and delivery across Indonesia.'
	},
	nav: {
		skipToContent: 'Skip to content',
		home: 'Home',
		breadcrumb: 'Breadcrumb',
		searchLabel: 'Search products',
		searchPlaceholder: 'Search products, categories or brands',
		accountAndCart: 'Account and cart',
		cart: 'Shopping cart',
		account: 'My account',
		language: 'Language'
	},
	footer: {
		help: 'Help',
		howToShop: 'How to shop',
		shipping: 'Shipping',
		returns: 'Returns',
		about: 'About',
		aboutUs: 'About us',
		privacy: 'Privacy policy',
		terms: 'Terms & conditions',
		rights: 'All rights reserved.'
	},
	home: {
		promo: 'Year-end sale',
		shopNow: 'Start shopping',
		seePromo: 'See offers',
		benefitsLabel: 'Why shop with us',
		freeShipping: 'Free shipping',
		freeShippingText: 'On orders over Rp 100.000',
		securePayment: 'Secure payment',
		securePaymentText: 'Bank transfer, e-wallets and QRIS',
		returns: 'Easy returns',
		returnsText: 'Within 7 days of delivery',
		byCategory: 'Shop by category',
		categoriesDown: 'Categories could not be loaded. Please reload the page in a moment.',
		noCategories: 'No categories yet.',
		newest: 'New arrivals',
		seeAll: 'See all'
	},
	listing: {
		sortLabel: 'Sort by',
		apply: 'Apply',
		newest: 'Newest',
		priceAsc: 'Price: low to high',
		priceDesc: 'Price: high to low',
		pagesLabel: 'Product pages',
		previous: 'Previous',
		next: 'Next',
		page: (n: number) => `Page ${n}`,
		empty: 'No products yet.'
	},
	category: {
		title: (name: string, page: number) => (page > 1 ? `${name} - Page ${page}` : name),
		description: (name: string) =>
			`Shop ${name} online at the best prices, with delivery across Indonesia.`,
		subcategories: 'Subcategories',
		empty: 'No products in this category yet.'
	},
	search: {
		label: 'Search products',
		placeholder: 'Search products',
		submit: 'Search',
		all: 'All products',
		titleFor: (q: string) => `Search results for "${q}"`,
		headingFor: (q: string) => `Results for "${q}"`,
		emptyFor: (q: string) => `No products found for "${q}". Try another keyword.`
	},
	product: {
		from: 'From',
		beforeDiscount: 'Price before discount',
		save: (percent: number) => `Save ${percent}%`,
		soldOut: 'Sold out',
		lowStock: 'Only a few left',
		inStock: 'In stock',
		weight: (gram: number) => `Weight ${gram} g`,
		cartSoon: 'Cart coming soon',
		description: 'Description',
		images: 'Product images',
		showImage: (n: number) => `Show image ${n}`,
		unavailable: '(sold out)',
		metaFallback: (name: string, site: string) => `Buy ${name} at ${site}.`
	},
	error: {
		notFoundTitle: 'Page not found',
		errorTitle: 'Something went wrong',
		notFoundText: 'The page you are looking for does not exist or has moved.',
		errorText: 'Sorry, something went wrong on our side. Please try again in a moment.',
		backHome: 'Back to home'
	}
};
