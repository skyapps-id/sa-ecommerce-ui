/** Backups and deleting data (server RFC 0025). */
export const dataId = {
	tab: 'Backup & Reset',
	description: 'Cadangkan data toko, atau hapus untuk mulai dari awal. Khusus Owner.',
	off: 'Backup belum aktif. Isi BACKUP_DIR di server, lalu nyalakan ulang servernya.',

	backupTitle: 'Backup Data',
	backupHelp: 'Satu file berisi seluruh database dan gambar toko.',
	daily: (n: number) =>
		`Backup otomatis setiap hari pukul 02.00 WIB. ${n} terbaru disimpan, ditambah satu per bulan selama setahun.`,
	dailyOff: 'Backup harian dimatikan di server. Buat backup sendiri secara berkala.',
	make: 'Buat backup',
	copyAway:
		'Backup tersimpan di server ini. Unduh dan simpan juga di tempat lain yang aman: isinya seluruh data pelanggan, tanpa enkripsi.',
	copies: {
		none: 'Belum ada salinan di tempat lain.',
		setUp: 'Atur penyimpanan file',
		running: (name: string) => `Menyalin ke ${name}…`,
		ok: (name: string, at: string) => `Disalin otomatis ke ${name}. Terakhir dicek ${at}.`,
		failed: (name: string) => `Penyalinan ke ${name} gagal. Dicoba lagi dalam 10 menit.`,
		has: (name: string) => `Ada salinan di ${name}`
	},
	encrypted: 'Isinya seluruh data pelanggan, tanpa enkripsi. Jaga akses ke file ini.',
	file: 'File',
	made: 'Dibuat',
	kind: 'Jenis',
	size: 'Ukuran',
	kinds: {
		daily: 'Harian',
		manual: 'Manual',
		'pre-wipe': 'Sebelum hapus data',
		'pre-restore': 'Sebelum pemulihan'
	},
	none: 'Belum ada backup.',
	download: (name: string) => `Unduh ${name}`,
	remove: (name: string) => `Hapus ${name}`,
	removeTitle: 'Hapus backup ini?',
	removeBody: (name: string) => `${name} dihapus dari server dan tidak bisa dikembalikan.`,
	removeCopy: 'Salinannya di cloud ikut dihapus.',
	removed: 'Backup dihapus.',
	restoreTitle: 'Memulihkan backup',
	restoreHelp:
		'Pemulihan mengganti seluruh isi toko, jadi hanya bisa lewat terminal server. Matikan server API dulu, lalu jalankan:',

	running: {
		backup: 'Membuat backup…',
		delete: 'Menghapus data…',
		copy: 'Menyalin file…'
	},
	runningPurge: 'Toko tidak bisa menerima pesanan sampai proses ini selesai.',
	backupDone: 'Backup selesai.',
	backupFailed: 'Backup gagal.',
	purgeDone: 'Data sudah dihapus.',
	purgeDoneHelp: (file: string) => `Backup sebelum penghapusan: ${file}`,
	purgeFailed: 'Penghapusan gagal. Tidak ada data yang dihapus.',

	resetTitle: 'Reset Data',
	resetHelp: 'Backup selalu dibuat dulu. Kalau backup gagal, tidak ada yang dihapus.',
	deleted: 'Dihapus',
	kept: 'Tetap ada',
	scopes: {
		transactions: {
			title: 'Hapus Semua Transaksi',
			help: 'Cocok setelah masa uji coba, sebelum toko mulai berjualan.',
			deleted:
				'Pesanan, pembayaran, pembelian, mutasi stok, kas, jurnal, tutup buku, ulasan, poin, dan keranjang.',
			kept: 'Produk, kategori, supplier, pelanggan, promosi, kurir, pengguna, dan semua pengaturan.',
			action: 'Hapus transaksi'
		},
		all: {
			title: 'Kosongkan Toko',
			help: 'Toko kembali seperti baru dipasang.',
			deleted:
				'Semua transaksi, produk, pelanggan, supplier, gambar, pengaturan toko, kunci penyedia, audit log, dan pengguna selain Owner.',
			kept: 'Akun Owner, data wilayah, akun dan satuan bawaan, format nomor dokumen, serta file di cloud.',
			action: 'Kosongkan toko'
		}
	},

	willDelete: 'Yang akan dihapus',
	nothing: 'Belum ada transaksi.',
	counts: {
		orders: 'Pesanan',
		purchases: 'Pembelian',
		stock_documents: 'Dokumen stok',
		stock_movements: 'Mutasi stok',
		cash_entries: 'Mutasi kas',
		journals: 'Jurnal',
		delivery_trips: 'Perjalanan kurir',
		reviews: 'Ulasan',
		products: 'Produk',
		customers: 'Pelanggan',
		suppliers: 'Supplier',
		promotions: 'Promosi & flash sale'
	},
	warnings: 'Perhatikan dulu',
	openOrders: (n: string) => `${n} pesanan yang sudah dibayar belum selesai.`,
	payable: (v: string) => `Hutang supplier ${v} ikut terhapus dari catatan.`,
	clearing: (v: string) =>
		`Uang ${v} yang belum cair dari payment gateway ikut terhapus dari catatan.`,

	keepStock: 'Bawa stok sekarang',
	keepStockHelp: (v: string) => `Senilai ${v}, menjadi stok awal. Jika mati, stok menjadi nol.`,
	keepCash: 'Bawa saldo kas & bank',
	keepCashHelp: 'Menjadi saldo awal. Jika mati, saldo menjadi nol.',
	resetNumbers: 'Mulai nomor dokumen dari awal',
	resetNumbersHelp: 'Jika mati, nomor melanjutkan yang terakhir.',
	bookkeeping: 'Pembukuan dimulai lagi hari ini.',

	password: 'Password Anda',
	storeName: (name: string) => `Ketik nama toko: ${name}`,
	wrongPassword: 'Password salah.',
	wrongName: 'Nama toko tidak sama.'
};
