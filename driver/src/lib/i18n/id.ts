/** Indonesian text only the driver app has; the rest is shared (packages/ui). */
export const id = {
	title: 'Aplikasi Kurir',
	subtitle: 'Masuk dengan akun kurir dari toko.',
	notDriver: 'Akun ini bukan kurir',
	notDriverText: 'Minta toko menambahkan akun ini di menu Kurir Toko, atau masuk dengan akun lain.',
	otherAccount: 'Masuk dengan akun lain',
	nav: { label: 'Menu utama', home: 'Beranda', history: 'Riwayat', account: 'Akun' },
	home: {
		today: 'Hari Ini',
		arrived: 'Sampai',
		left: 'Belum diantar'
	},
	/** The way to one stop. */
	way: {
		minutes: (n: number) => `${n} menit`,
		fromYou: (distance: string) => `${distance} dari posisi Anda, belum termasuk macet`,
		fromStore: (distance: string) => `${distance} dari toko, belum termasuk macet`,
		whole: (distance: string, minutes: number) => `Total ${distance}, ± ${minutes} menit`
	},
	trip: {
		stops: 'Tujuan',
		later: 'Setelah Ini',
		note: 'Catatan dari toko',
		details: 'Rincian',
		noPin: 'Belum ada titik peta',
		toCollect: 'Masih ditagih',
		held: 'Uang di tangan',
		allVisited: 'Semua tujuan sudah dikunjungi',
		bringBack: (n: number) => `Bawa ${n} pesanan yang gagal kembali ke toko.`,
		demo: 'Mode demo: posisi disimulasikan, bukan dari GPS.'
	},
	history: {
		title: 'Riwayat',
		trips: 'Perjalanan Selesai',
		empty: 'Belum ada perjalanan selesai',
		emptyHelp: 'Perjalanan yang sudah selesai tersimpan di sini.',
		more: 'Muat lebih banyak'
	},
	account: {
		title: 'Akun',
		settings: 'Pengaturan',
		dark: 'Tema gelap',
		vehicle: { motorcycle: 'Motor', car: 'Mobil', van: 'Van' }
	}
};

export type Messages = typeof id;
