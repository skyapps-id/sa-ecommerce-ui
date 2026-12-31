/** Branches of the store (server RFC 0027). */
export const branchesId = {
	title: 'Cabang',
	description:
		'Tiap cabang mengirim pesanan dari gudang onlinenya, dengan alamat asal dan kurir toko sendiri.',
	branch: 'Cabang',
	all: 'Semua cabang',
	pick: 'Pilih cabang',
	pickHelp: 'Daftar dan laporan mengikuti pilihan ini.',
	several: 'Beberapa cabang',
	company: 'Perusahaan',
	shared: 'Semua cabang (milik perusahaan)',

	add: 'Tambah cabang',
	edit: (name: string) => `Ubah ${name}`,
	newTitle: 'Cabang Baru',
	editTitle: 'Ubah Cabang',
	name: 'Nama',
	namePlaceholder: 'Mis. Cabang Jakarta',
	code: 'Kode',
	city: 'Kota',
	cityHelp: 'Tampil di bawah produk sebagai lokasi pengirim. Kosong: ikut kota alamat pengirim.',
	phone: 'Telepon',
	hq: 'Pusat',
	saved: 'Cabang disimpan.',
	created: 'Cabang dibuat. Lengkapi alamat dan gudangnya, lalu aktifkan.',
	opened: (name: string) => `${name} aktif. Produknya sekarang bisa dibeli di toko.`,
	closed: (name: string) => `${name} dinonaktifkan.`,

	address: 'Alamat pengirim',
	noAddress: 'Belum diisi',
	noPin: 'Alamat ada, titik peta belum',
	warehouse: 'Gudang online',
	noWarehouse: 'Belum ada gudang',
	shipping: 'Atur pengiriman',
	setAddress: 'Isi alamat',
	setWarehouse: 'Buat gudang',
	activate: 'Aktifkan',
	deactivate: 'Nonaktifkan',
	notReady: 'Lengkapi alamat, titik peta, dan gudang online dulu.',
	closeTitle: (name: string) => `Nonaktifkan ${name}?`,
	closeBody:
		'Produk di cabang ini tidak bisa dibeli lagi di toko. Cabang yang masih punya stok, pesanan berjalan, atau perjalanan kurir tidak bisa dinonaktifkan.',

	userTitle: 'Akses cabang',
	userAll: 'Semua cabang',
	userAllHelp: 'Termasuk produk, promo, akuntansi, dan pengaturan.',
	userSome: 'Cabang tertentu',
	userSomeHelp: 'Hanya pesanan, stok, pembelian, dan kas cabang yang dipilih.',
	userNone: 'Pilih minimal satu cabang.',

	warehouseLocked: 'Gudang yang sudah punya mutasi stok tidak bisa pindah cabang.',
	cashHelp: 'Kas tunai milik satu cabang. Rekening bank bisa dipakai bersama.',
	txFor: 'Untuk cabang',
	txForHelp: 'Menentukan masuk ke laba rugi cabang mana.',
	shippingTitle: 'Pengiriman Cabang',
	shippingOf: (name: string) => `Pengiriman ${name}`,
	shippingHelp: 'Alamat pengirim, kurir toko, dan ambil di toko.',
	perBranch: 'Alamat pengirim, kurir toko, dan ambil di toko diatur di masing-masing cabang.',
	openBranches: 'Buka Cabang',

	bill: 'Dibayar Bersama',
	billHelp: 'Satu checkout, satu pembayaran, dikirim dari cabang berbeda.',
	billTotal: 'Total tagihan',
	cancelSiblings: (nos: string) =>
		`Tagihannya satu dengan ${nos}, dan belum dibayar. Pesanan itu ikut dibatalkan.`,
	cancelKeeps: (nos: string) =>
		`Pesanan ${nos} dari checkout yang sama tetap berjalan, termasuk potongan promonya.`,

	reportWide:
		'Data di halaman ini selalu untuk seluruh perusahaan, tidak mengikuti cabang yang dipilih.',
	profitOf: 'Cabang',
	profitTitle: 'Laba Rugi per Cabang',
	profitHelp: 'Jumlah semua baris sama dengan angka gabungan.'
};
