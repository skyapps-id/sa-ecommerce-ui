/** Object storage for images and copies of backups (server RFC 0026). */
export const storageId = {
	tab: 'Penyimpanan File',
	description: 'Tentukan tempat menyimpan gambar toko dan salinan backup. Khusus Owner.',

	providersTitle: 'Akun Penyimpanan',
	providersHelp: 'Hubungkan akun cloud toko. Boleh lebih dari satu.',
	savedToast: (name: string) => `${name} terhubung.`,
	testOk: 'Akun bisa dipakai: file percobaan berhasil ditulis, dibaca, dan dihapus.',
	disconnectBody:
		'Kuncinya dihapus dari toko, file di akun itu tidak. Pindahkan dulu gambar yang masih di sana, supaya tetap tampil di toko.',
	guideTitle: 'Yang perlu disiapkan',
	guides: {
		s3: [
			'Buat bucket di konsol AWS, lalu catat region-nya.',
			'Buat access key untuk user IAM yang boleh membaca, menulis, menghapus, dan melihat daftar file di bucket itu.',
			'Alamat publik gambar: domain CloudFront, atau alamat bucket yang sudah dibuka untuk publik.'
		],
		gcs: [
			'Buat bucket di Google Cloud Storage.',
			'Buka Settings > Interoperability, lalu buat HMAC key untuk service account. Isi Access key dan Secret di sini.',
			'Alamat publik gambar: https://storage.googleapis.com/nama-bucket, jika bucket dibuka untuk publik.'
		],
		wasabi: [
			'Buat bucket di konsol Wasabi, lalu catat region-nya.',
			'Buat access key di menu Access Keys.',
			'Akses publik dibatasi Wasabi dan perlu diminta ke dukungan mereka. Tanpa itu, kosongkan alamat publik gambar.'
		],
		r2: [
			'Buat bucket di menu R2 Cloudflare. Account ID ada di halaman yang sama.',
			'Buat API token R2 dengan izin Object Read & Write.',
			'Alamat publik gambar: hubungkan domain sendiri ke bucket. Alamat r2.dev dibatasi dan hanya untuk uji coba.'
		],
		s3compatible: [
			'Untuk penyedia lain yang mendukung API S3, misalnya MinIO atau DigitalOcean Spaces.',
			'Isi endpoint, region, dan access key dari dashboard penyedianya.'
		]
	} as Record<string, string[]>,
	refused: {
		NoSuchBucket: (b: string) => `Bucket ${b} tidak ditemukan. Periksa nama dan region-nya.`,
		AccessDenied: (b: string) =>
			`Kunci ini tidak punya izin penuh di bucket ${b}: baca, tulis, hapus, dan lihat daftar file.`,
		InvalidAccessKeyId: () => 'Access key ID tidak dikenal.',
		SignatureDoesNotMatch: () => 'Secret access key salah.',
		IMAGE_URL: (status: string) =>
			`Gambar di alamat publik tidak bisa dibuka${status ? ` (kode ${status})` : ''}. Periksa alamatnya, dan pastikan bucket gambar dibuka untuk publik.`,
		BACKUP_PUBLIC: (b: string) =>
			`Bucket ${b} bisa dibaca siapa saja, padahal backup berisi data pelanggan. Jadikan privat dulu.`
	} as Record<string, (about: string) => string>,
	refusedOther: (reason: string) => `Ditolak: ${reason}`,

	routesTitle: 'Tujuan File',
	routesHelp:
		'Berlaku untuk file baru. Gambar yang sudah ada tetap di tempatnya sampai dipindahkan.',
	images: 'Gambar toko',
	imagesHere: 'Server ini',
	imagesHereHelp: 'Gambar ikut masuk ke file backup.',
	imagesCloudHelp: 'Gambar di cloud tidak ikut di file backup.',
	backups: 'Salinan backup',
	backupsNone: 'Tidak disalin',
	backupsNoneHelp: 'Backup hanya ada di server ini. Kalau disknya rusak, backup ikut hilang.',
	backupsCloudHelp: 'Setiap backup disalin otomatis, dengan aturan simpan yang sama.',
	routesSaved: 'Tujuan file disimpan.',

	moveTitle: 'Gambar yang sudah ada',
	moveHelp: (to: string) =>
		`Salin semua gambar ke ${to} dan perbarui link-nya. File lama tidak dihapus.`,
	move: 'Pindahkan gambar',
	moveConfirmTitle: (to: string) => `Pindahkan gambar ke ${to}?`,
	moveConfirmBody:
		'Toko tetap bisa dipakai selama proses berjalan. Kalau gagal di tengah jalan, link lama tetap berlaku.',
	moving: (done: string, total: string) => `Menyalin gambar: ${done} dari ${total}`,
	moved: (n: string) => `${n} gambar sudah di tempat baru.`,
	moveMissing: (n: string) => `${n} gambar tidak ditemukan di mana pun, jadi tidak tampil di toko.`,
	moveFailed: 'Pemindahan berhenti. Link lama tetap berlaku, jadi aman dicoba lagi.'
};
