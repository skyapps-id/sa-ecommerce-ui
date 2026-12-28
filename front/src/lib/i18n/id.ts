/** Indonesian storefront text: the source every other language must match. */
export const id = {
	site: {
		tagline: 'Belanja kebutuhan harian, cepat dan aman',
		description:
			'Belanja online produk pilihan dengan harga terbaik, pembayaran aman, dan pengiriman ke seluruh Indonesia.'
	},
	nav: {
		skipToContent: 'Langsung ke konten',
		home: 'Beranda',
		breadcrumb: 'Breadcrumb',
		searchLabel: 'Cari produk',
		searchPlaceholder: 'Cari produk, kategori, atau merek',
		accountAndCart: 'Akun dan keranjang',
		cart: 'Keranjang belanja',
		account: 'Akun saya',
		language: 'Bahasa'
	},
	footer: {
		help: 'Bantuan',
		howToShop: 'Cara belanja',
		shipping: 'Pengiriman',
		returns: 'Pengembalian',
		about: 'Tentang',
		aboutUs: 'Tentang kami',
		privacy: 'Kebijakan privasi',
		terms: 'Syarat & ketentuan',
		rights: 'Semua hak dilindungi.'
	},
	home: {
		promo: 'Promo akhir tahun',
		shopNow: 'Mulai belanja',
		seePromo: 'Lihat promo',
		benefitsLabel: 'Keunggulan',
		freeShipping: 'Gratis ongkir',
		freeShippingText: 'Untuk belanja di atas Rp 100.000',
		securePayment: 'Pembayaran aman',
		securePaymentText: 'Transfer bank, e-wallet, dan QRIS',
		returns: 'Bisa dikembalikan',
		returnsText: '7 hari setelah barang diterima',
		byCategory: 'Belanja per kategori',
		categoriesDown: 'Kategori belum bisa dimuat. Coba muat ulang halaman sebentar lagi.',
		noCategories: 'Belum ada kategori.',
		newest: 'Produk terbaru',
		seeAll: 'Lihat semua'
	},
	listing: {
		sortLabel: 'Urutkan',
		apply: 'Terapkan',
		newest: 'Terbaru',
		priceAsc: 'Harga terendah',
		priceDesc: 'Harga tertinggi',
		pagesLabel: 'Halaman produk',
		previous: 'Sebelumnya',
		next: 'Berikutnya',
		page: (n: number) => `Halaman ${n}`,
		empty: 'Belum ada produk.'
	},
	category: {
		title: (name: string, page: number) => (page > 1 ? `${name} - Halaman ${page}` : name),
		description: (name: string) =>
			`Belanja ${name} online dengan harga terbaik dan pengiriman ke seluruh Indonesia.`,
		subcategories: 'Sub-kategori',
		empty: 'Belum ada produk di kategori ini.'
	},
	search: {
		label: 'Cari produk',
		placeholder: 'Cari produk',
		submit: 'Cari',
		all: 'Semua produk',
		titleFor: (q: string) => `Hasil pencarian "${q}"`,
		headingFor: (q: string) => `Hasil untuk "${q}"`,
		emptyFor: (q: string) => `Tidak ada produk untuk "${q}". Coba kata kunci lain.`
	},
	product: {
		from: 'Mulai',
		beforeDiscount: 'Harga sebelum diskon',
		save: (percent: number) => `Hemat ${percent}%`,
		soldOut: 'Stok habis',
		lowStock: 'Sisa sedikit, segera pesan',
		inStock: 'Stok tersedia',
		weight: (gram: number) => `Berat ${gram} g`,
		cartSoon: 'Keranjang segera hadir',
		description: 'Deskripsi',
		images: 'Gambar produk',
		showImage: (n: number) => `Tampilkan gambar ${n}`,
		unavailable: '(habis)',
		metaFallback: (name: string, site: string) => `Beli ${name} di ${site}.`
	},
	error: {
		notFoundTitle: 'Halaman tidak ditemukan',
		errorTitle: 'Terjadi kesalahan',
		notFoundText: 'Halaman yang Anda cari tidak ada atau sudah dipindahkan.',
		errorText: 'Maaf, ada gangguan di sisi kami. Coba lagi beberapa saat lagi.',
		backHome: 'Kembali ke beranda'
	}
};

export type Messages = typeof id;
