/** Object storage for images and copies of backups (server RFC 0026). */
export const storageId = {
	tab: 'Penyimpanan File',
	description: 'Pilih satu tempat untuk menyimpan gambar toko dan salinan backup. Khusus Owner.',

	title: 'Tempat Menyimpan File',
	help: 'Pilih salah satu. Gambar baru dan salinan backup disimpan di sana.',
	here: 'Server ini',
	hereAbout: 'Tanpa akun cloud',
	hereRisk: 'Gambar dan backup hanya ada di server ini. Kalau disknya rusak, keduanya ikut hilang.',
	other: 'Lainnya (S3-compatible)',
	about: {
		s3: 'AWS, tersedia region Jakarta',
		gcs: 'Google, memakai HMAC key',
		wasabi: 'Akses publik dibatasi',
		r2: 'Butuh domain sendiri untuk gambar',
		s3compatible: 'Misalnya MinIO'
	} as Record<string, string>,
	inUse: 'Dipakai',
	use: 'Simpan & gunakan',
	saved: (name: string) => `File baru disimpan di ${name}.`,
	notInBackup: 'Gambar di cloud tidak ikut di file backup.',
	testOk: 'Akun bisa dipakai: file percobaan berhasil ditulis, dibaca, dan dihapus.',
	disconnectBody:
		'Kuncinya dihapus dari toko, file di akun itu tidak. Pindahkan dulu gambar yang masih di sana, supaya tetap tampil di toko.',
	guideTitle: 'Yang perlu disiapkan',
	guides: {
		s3: [
			'Buat dua bucket di konsol AWS, lalu catat region-nya.',
			'Buat access key untuk user IAM yang boleh membaca, menulis, menghapus, dan melihat daftar file di kedua bucket itu.',
			'Alamat publik gambar: domain CloudFront, atau alamat bucket yang sudah dibuka untuk publik.'
		],
		gcs: [
			'Buat dua bucket di Google Cloud Storage.',
			'Buka Settings > Interoperability, lalu buat HMAC key untuk service account. Isi Access key dan Secret di sini.',
			'Alamat publik gambar: https://storage.googleapis.com/nama-bucket, jika bucket dibuka untuk publik.'
		],
		wasabi: [
			'Buat dua bucket di konsol Wasabi, lalu catat region-nya.',
			'Buat access key di menu Access Keys.',
			'Akses publik dibatasi Wasabi dan perlu diminta ke dukungan mereka. Tanpa itu, kosongkan alamat publik gambar.'
		],
		r2: [
			'Buat dua bucket di menu R2 Cloudflare. Account ID ada di halaman yang sama.',
			'Buat API token R2 dengan izin Object Read & Write.',
			'Alamat publik gambar: hubungkan domain sendiri ke bucket. Alamat r2.dev dibatasi dan hanya untuk uji coba.'
		],
		s3compatible: [
			'Untuk penyedia lain yang mendukung API S3, misalnya MinIO atau DigitalOcean Spaces.',
			'Buat dua bucket, lalu isi endpoint, region, dan access key dari dashboard penyedianya.'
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
