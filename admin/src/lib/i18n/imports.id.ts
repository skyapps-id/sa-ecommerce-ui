import type { ImportKind } from '@sa-ecommerce/api';

/** Importing CSV files (server RFC 0024). */
export const importsId = {
	button: 'Impor CSV',
	title: {
		categories: 'Impor Kategori',
		products: 'Impor Produk',
		suppliers: 'Impor Supplier',
		'stock-adjustments': 'Impor Penyesuaian Stok',
		'stock-opnames': 'Impor Stok Opname'
	} as Record<ImportKind, string>,
	about: {
		categories:
			'Kategori dengan nama atau slug yang sama diubah, sisanya ditambah. Tulis kategori induk di atas anaknya.',
		products:
			'Satu baris untuk satu varian. SKU yang sudah ada diubah, sisanya ditambah. Foto ditambahkan setelah impor.',
		suppliers:
			'Supplier dengan kode yang sama diubah. Tanpa kode, supplier baru mendapat nomor otomatis.',
		'stock-adjustments':
			'Hasilnya draf yang masih bisa dicek. Stok baru berubah setelah draf diposting. Maksimal 500 baris.',
		'stock-opnames':
			'Hasilnya draf yang masih bisa dicek. Impor segera setelah selesai menghitung, karena stok sistem diambil saat impor.'
	} as Record<ImportKind, string>,
	/** Importing into an opname that is open already. */
	aboutDraft:
		'Barang di file dicatat ke opname ini. Barang yang sudah dihitung diganti dengan angka baru. Impor segera setelah selesai menghitung, karena stok sistem diambil saat impor.',
	hint: {
		categories: 'Sel kosong berarti data lama tidak diubah.',
		products:
			'Sel kosong berarti data lama tidak diubah. Kategori dan satuan harus sudah ada. Stok awal hanya berlaku untuk varian baru.',
		suppliers: 'Sel kosong berarti data lama tidak diubah.',
		'stock-adjustments':
			'Kolom reason menentukan arahnya: opening dan found menambah stok, sedangkan loss, damage, scrap, dan expiry mengurangi. Kolom sku juga menerima barcode.',
		'stock-opnames':
			'Jumlah kosong berarti belum dihitung, 0 berarti habis. Kolom sku juga menerima barcode.'
	} as Record<ImportKind, string>,
	excel:
		'Di Excel, format kolom berisi kode atau nomor panjang (barcode, telepon, rekening) sebagai Teks supaya angka 0 di depan tidak hilang.',
	step1: 'Isi template',
	step2: 'Pilih file CSV',
	template: 'Unduh template',
	countSheet: 'Unduh lembar hitung',
	columns: 'Kolom di template',
	required: 'wajib',
	drop: 'Taruh file CSV di sini',
	browse: 'Pilih file',
	limits: 'CSV, maksimal 2 MB dan 2.000 baris',
	checking: (name: string) => `Memeriksa ${name}…`,
	pickWarehouse: 'Pilih gudang dulu.',
	another: 'Ganti file',
	line: 'Baris',
	data: 'Data',
	details: 'Isi',
	result: 'Hasil',
	all: 'Semua',
	status: { new: 'Baru', update: 'Diubah', error: 'Bermasalah' },
	nothing: 'Tidak ada baris yang bisa diimpor.',
	more: (shown: string, total: string) => `Menampilkan ${shown} dari ${total} baris.`,
	ignored: (names: string) => `Kolom ini tidak dikenal dan dilewati: ${names}.`,
	blank: (n: string) => `${n} baris tanpa jumlah dilewati karena belum dihitung.`,
	skipBad: (n: string) => `${n} baris bermasalah akan dilewati.`,
	fixBad: (n: string) => `Perbaiki ${n} baris bermasalah dulu, lalu pilih filenya lagi.`,
	save: (n: string) => `Impor ${n} baris`,
	saving: 'Mengimpor…',
	saveWait: 'Jangan tutup halaman ini sampai selesai.',
	done: (created: string, updated: string) => `Impor selesai: ${created} baru, ${updated} diubah.`,
	leftOver: (n: string) =>
		`${n} baris belum masuk. Perbaiki di filemu, lalu impor lagi. Baris yang sudah masuk aman diimpor ulang.`,
	close: 'Selesai',
	draftReady: 'Draf siap dicek.',
	stockSkipped: 'Stok awal dilewati karena varian ini sudah ada.',
	file: {
		empty: 'File ini kosong.',
		not_csv: 'File ini bukan CSV. Di Excel, pilih Simpan Sebagai lalu CSV UTF-8.',
		too_large: 'File terlalu besar. Maksimal 2 MB.',
		no_file: 'File tidak bisa dibaca. Pilih lagi filenya.',
		missing_column: 'Kolom wajib tidak ada: {column}. Pakai template supaya kolomnya sesuai.',
		duplicate_column: 'Kolom ini muncul dua kali: {column}.',
		quote: 'Tanda kutip di baris {line} tidak ditutup.',
		too_many_rows: 'Barisnya terlalu banyak. Maksimal {max} baris per file.'
	} as Record<string, string>,
	reasons: {
		required: 'wajib diisi',
		number: 'harus berupa angka',
		ambiguous_number: 'tidak jelas ribuan atau desimal. Tulis 1000 atau 1,5',
		yes_no: 'isi ya atau tidak',
		date: 'isi tanggal seperti 2026-12-31',
		not_found: 'tidak ditemukan',
		taken: 'sudah dipakai data lain',
		duplicate: 'sudah ada di baris lain file ini',
		locked: 'tidak bisa diubah lagi',
		invalid: 'isinya tidak sesuai',
		scientific: 'angkanya sudah diubah Excel. Format kolom sebagai Teks lalu isi ulang',
		too_many_cells: 'Selnya lebih banyak dari kolom. Beri tanda kutip pada teks yang berisi koma.',
		internal: 'Gagal disimpan. Coba impor baris ini lagi.',
		ambiguous_name: 'dipakai lebih dari satu data. Isi SKU atau slug yang sudah ada',
		name_exists: 'sudah ada. Isi kodenya kalau ingin mengubah',
		other_product: 'milik produk lain',
		options_differ: 'pilihan varian berbeda dari baris lain produk ini',
		same_product: 'Baris lain dari produk ini bermasalah.',
		batch_required: 'wajib untuk barang ber-batch',
		batch_expiry: 'berbeda dengan batch yang sudah ada',
		out_of_scope: 'di luar cakupan opname ini'
	} as Record<string, string>,
	/** What a column takes, said when its value is "invalid". */
	expects: {
		status: 'isi draft, active, atau archived',
		cost_method: 'isi average atau fifo',
		slug: 'hanya huruf kecil, angka, dan tanda hubung',
		slug_en: 'hanya huruf kecil, angka, dan tanda hubung',
		email: 'format email tidak benar',
		phone: 'format nomor telepon tidak benar',
		barcode: 'harus 8, 12, 13, atau 14 angka',
		weight_gram: 'harus lebih dari 0',
		price: 'harus lebih dari 0',
		compare_at_price: 'harus lebih besar dari harga jual',
		qty: 'tidak bisa dipakai. Cek tanda minus, nol, atau desimalnya',
		reason: 'isi opening, found, loss, damage, scrap, atau expiry',
		payment_term_days: 'isi jumlah hari, mulai dari 0'
	} as Record<string, string>,
	fields: {
		name: 'Nama',
		parent: 'Induk',
		name_en: 'Nama Inggris',
		slug: 'Slug',
		sort_order: 'Urutan',
		is_active: 'Aktif',
		code: 'Kode',
		contact_name: 'Nama kontak',
		phone: 'Telepon',
		email: 'Email',
		address: 'Alamat',
		tax_id: 'NPWP',
		payment_term_days: 'Tempo hari',
		bank_name: 'Bank',
		bank_account_no: 'No. rekening',
		bank_account_name: 'Atas nama',
		notes: 'Catatan',
		sku: 'SKU',
		category: 'Kategori',
		price: 'Harga',
		weight_gram: 'Berat gram',
		compare_at_price: 'Harga coret',
		barcode: 'Barcode',
		unit: 'Satuan',
		option1_name: 'Varian 1',
		option1_value: 'Pilihan varian 1',
		option2_name: 'Varian 2',
		option2_value: 'Pilihan varian 2',
		option3_name: 'Varian 3',
		option3_value: 'Pilihan varian 3',
		initial_stock: 'Stok awal',
		initial_cost: 'Harga pokok awal',
		min_stock_qty: 'Stok minimum',
		cost_method: 'Metode HPP',
		is_lot_tracked: 'Pakai batch',
		status: 'Status',
		description: 'Deskripsi',
		description_en: 'Deskripsi Inggris',
		qty: 'Jumlah',
		reason: 'Alasan',
		unit_cost: 'Harga pokok',
		batch_code: 'Kode batch',
		expiry_date: 'Kedaluwarsa',
		system: 'Sistem',
		diff: 'Selisih'
	} as Record<string, string>
};
