/** Payment gateways and carriers (server RFC 0022 §5). */
export const integrationsId = {
	paymentDescription: 'Atur penyedia, metode, dan akun tujuan uang pembeli.',
	paymentTitle: 'Penyedia Pembayaran',
	paymentHelp: 'Hubungkan akun payment gateway toko. Boleh lebih dari satu.',
	shippingTitle: 'Penyedia Pengiriman',
	shippingHelp: 'Hubungkan akun ekspedisi toko. Boleh lebih dari satu.',
	connected: 'Terhubung',
	notConnected: 'Belum diatur',
	unreadable: 'Perlu diisi ulang',
	builtIn: 'Bawaan',
	sandboxPayment: 'Halaman uji di server ini. Tidak ada uang sungguhan.',
	sandboxShipping: 'Kurir dan tarif simulasi. Tidak ada paket sungguhan.',
	unused: 'Belum dipakai',
	usedFor: 'Dipakai untuk',
	fromEnv: 'Kunci dari file .env server',
	keysUpdated: (at: string) => `Kunci diubah ${at}`,
	setUp: 'Atur',
	connect: 'Hubungkan',
	secretMissing:
		'Kunci belum bisa disimpan dari sini. Isi SETTINGS_SECRET di server dulu (minimal 32 karakter acak), lalu nyalakan ulang servernya.',
	unreadableHelp:
		'Kunci yang tersimpan tidak bisa dibuka karena SETTINGS_SECRET di server berubah. Isi lagi kuncinya.',

	dialogTitle: (name: string) => `Atur ${name}`,
	dialogHelp: 'Kunci disimpan terenkripsi dan tidak pernah ditampilkan lagi.',
	fields: {
		region: 'Region',
		account_id: 'Account ID',
		endpoint: 'Endpoint',
		access_key_id: 'Access key ID',
		secret_access_key: 'Secret access key',
		image_bucket: 'Bucket gambar',
		image_url: 'Alamat publik gambar',
		backup_bucket: 'Bucket backup',
		mode: 'Mode',
		client_id: 'Client ID',
		secret_key: 'Secret key',
		api_key: 'API key',
		collection: 'Penyerahan paket',
		webhook_header: 'Nama header webhook',
		webhook_secret: 'Kunci webhook',
		payment: 'Bayar penjemputan',
		pin: 'PIN saldo'
	} as Record<string, string>,
	options: {
		sandbox: 'Uji coba (sandbox)',
		production: 'Produksi',
		pickup: 'Kurir menjemput',
		drop_off: 'Antar ke agen',
		credit: 'Potong saldo',
		cash: 'Tunai ke kurir'
	} as Record<string, string>,
	hints: {
		region: 'Sama dengan region bucket. Contoh: ap-southeast-3.',
		endpoint: 'Alamat API S3 tanpa nama bucket. Contoh: https://s3.contoh.com.',
		image_bucket: 'Untuk gambar produk, banner, dan logo.',
		image_url:
			'Contoh: https://img.tokoanda.com. Kosongkan jika bucket privat: gambar disajikan lewat server toko.',
		backup_bucket: 'Harus privat dan berbeda dari bucket gambar.',
		pin: 'Hanya jika akun Anda memakai PIN.',
		webhook_header: 'Sama dengan "signature key" di dashboard Biteship.',
		webhook_secret: 'Sama dengan "signature secret" di dashboard Biteship.',
		mode: 'Sandbox dan produksi punya kunci yang berbeda.'
	} as Record<string, string>,
	saved: (hint: string) => `Tersimpan ${hint}`,
	keep: 'Kosongkan jika tidak diubah.',
	refill: 'Isi lagi: akunnya berbeda.',
	optional: 'opsional',
	generate: 'Buat acak',
	webhookUrl: 'URL webhook',
	webhookHelp: (name: string) =>
		`Tempel di dashboard ${name} supaya status pesanan ikut berubah sendiri.`,
	webhookLocal:
		'Alamat ini hanya bisa dibuka dari komputer ini. Isi PUBLIC_API_URL di server dengan alamat publik agar penyedia bisa mengirim kabar.',
	copy: 'Salin',
	copied: 'Disalin.',
	test: 'Tes koneksi',
	testing: 'Menghubungi…',
	testOk: 'Kunci diterima.',
	testRefused: (reason: string) => `Ditolak: ${reason}`,
	testNoAnswer: 'Tidak ada jawaban yang jelas. Coba lagi sebentar lagi.',
	savedToast: (name: string) => `${name} disimpan dan langsung dipakai.`,
	disconnect: 'Putuskan',
	disconnectTitle: (name: string) => `Putuskan ${name}?`,
	disconnectBody:
		'Kuncinya dihapus. Kabar tentang pembayaran dan paket lama dari penyedia ini tidak akan diterima lagi.',
	disconnected: (name: string) => `${name} diputus.`,
	errors: {
		required: 'Wajib diisi.',
		chars: 'Tanpa spasi atau karakter khusus.',
		tooLong: 'Terlalu panjang.',
		reasons: {
			'must be a https url': 'Harus alamat lengkap yang diawali https://.',
			'not in the right form': 'Formatnya tidak sesuai.',
			'not a bucket name': 'Nama bucket tidak valid.',
			'must be another bucket': 'Harus berbeda dari bucket gambar: isinya bisa dilihat siapa saja.'
		} as Record<string, string>
	},

	off: 'Tidak ditawarkan',
	routesSaved: 'Pembagian disimpan dan langsung berlaku.',
	noneConnected: 'Hubungkan penyedia dulu.',

	transfer: {
		title: 'Transfer Bank',
		help: 'Pembeli transfer langsung ke rekening toko, tanpa payment gateway. Anda mengecek uangnya masuk.',
		on: 'Terima transfer bank',
		onHelp: 'Total tiap pesanan dikurangi kode unik 3 digit supaya mudah dicari di mutasi.',
		accounts: 'Rekening tujuan',
		accountsHelp: 'Kalau lebih dari satu, pembeli memilih sendiri.',
		incomplete: 'Lengkapi nama bank, nomor rekening, dan atas nama dulu.',
		inactive: 'Rekening ini nonaktif.',
		none: 'Belum ada rekening bank.',
		manage: 'Buka Kas & Bank',
		pick: 'Pilih minimal satu rekening.',
		saved: 'Transfer bank disimpan.'
	},
	paymentRoutesTitle: 'Metode Pembayaran',
	paymentRoutesHelp:
		'Pilih penyedia untuk tiap jenis, lalu metode yang tampil di toko. Pembayaran yang sudah dibuat tetap di penyedia lamanya.',
	where: 'Pembeli memilih metode',
	inStore: 'Di toko',
	inStoreHelp: 'Metode dipilih saat checkout.',
	hosted: (name: string) => `Di halaman ${name}`,
	hostedHelp: (name: string) => `Semua metode yang aktif di akun ${name}.`,
	kinds: {
		qris: 'QRIS',
		va: 'Virtual account',
		ewallet: 'E-wallet',
		card: 'Kartu',
		store: 'Gerai ritel'
	} as Record<string, string>,
	activeOnly: (name: string) => `Centang hanya metode yang aktif di akun ${name}.`,
	shownInStore: 'Yang dicentang tampil di toko.',
	needMethod: 'Centang minimal satu metode.',
	nothingOn: 'Belum ada metode yang ditawarkan. Pembeli tidak bisa checkout.',

	shippingRoutesTitle: 'Pembagian Layanan',
	shippingRoutesHelp:
		'Tiap jenis layanan dilayani satu penyedia. Pesanan yang sudah masuk tetap di penyedia lamanya.',
	groups: {
		instant: 'Instan',
		same_day: 'Same day',
		next_day: 'Next day',
		regular: 'Reguler',
		cargo: 'Kargo'
	} as Record<string, string>,
	groupHelp: {
		instant: 'Sampai dalam hitungan jam',
		same_day: 'Sampai hari yang sama',
		next_day: 'Sampai besok',
		regular: 'Beberapa hari, termasuk ekonomi',
		cargo: 'Paket berat dan besar'
	} as Record<string, string>,
	allCouriers: 'Semua kurir ditawarkan',
	someCouriers: (n: number) => `${n} kurir dipilih`,

	channelsTitle: 'Biaya & Akun Tujuan'
};
