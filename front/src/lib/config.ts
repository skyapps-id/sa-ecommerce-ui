import type { Locale, PublicStore } from '@sa-ecommerce/api';

const TEXT: Record<Locale, { tagline: string; description: string }> = {
	id: {
		tagline: 'Belanja kebutuhan harian, cepat dan aman',
		description:
			'Belanja online produk pilihan dengan harga terbaik, pembayaran aman, dan pengiriman ke seluruh Indonesia.'
	},
	en: {
		tagline: 'Everyday shopping, fast and safe',
		description:
			'Shop hand-picked products online at the best prices, with secure payment and delivery across Indonesia.'
	}
};

/**
 * Only used while the API is unreachable: the real identity is set in the
 * admin (Settings → General and SEO, server RFC 0013).
 */
export function fallbackStore(locale: Locale): PublicStore {
	return {
		name: 'SA Store',
		logo_url: '',
		show_name: true,
		icon_url: '',
		theme_color: '',
		header_color: '',
		footer_color: '',
		...TEXT[locale],
		email: '',
		phone: '',
		whatsapp: '',
		address: '',
		hours: '',
		instagram: '',
		facebook: '',
		tiktok: '',
		youtube: '',
		seo: { title: '', description: '', image_url: '', google_verification: '', hidden: false },
		places: [],
		catalog_mode: false
	};
}
