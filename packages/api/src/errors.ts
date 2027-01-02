import type { Locale } from './locale';

/**
 * The server answers with English messages; the UI shows text by error code
 * and language (server RFC 0002, RFC 0005). Add a line in both languages for
 * every new code in apperror/codes.go.
 */
export const ERROR_MESSAGES: Record<Locale, Record<string, string>> = {
	id: {
		INVALID_REQUEST: 'Permintaan tidak valid.',
		VALIDATION_FAILED: 'Data yang dikirim belum benar.',
		INTERNAL_ERROR: 'Terjadi kesalahan di server. Coba lagi nanti.',
		UNAUTHORIZED: 'Sesi berakhir. Silakan masuk lagi.',
		FORBIDDEN: 'Anda tidak punya akses untuk tindakan ini.',
		NOT_FOUND: 'Data tidak ditemukan.',
		NETWORK_ERROR: 'Tidak dapat terhubung ke server.',
		UNKNOWN: 'Terjadi kesalahan.',

		DATA_BUSY:
			'Backup atau penghapusan lain sedang berjalan, atau toko sedang terlalu sibuk. Coba lagi sebentar lagi.',
		BACKUP_FAILED: 'Backup tidak bisa dibuat. Periksa ruang disk dan log server.',
		BACKUP_NOT_FOUND: 'File backup tidak ditemukan.',

		CATEGORY_NOT_FOUND: 'Kategori tidak ditemukan.',
		CATEGORY_SLUG_TAKEN: 'Slug kategori sudah dipakai.',
		CATEGORY_IN_USE: 'Kategori masih punya sub-kategori atau produk, jadi tidak bisa dihapus.',

		PRODUCT_NOT_FOUND: 'Produk tidak ditemukan.',
		PRODUCT_SLUG_TAKEN: 'Slug produk sudah dipakai.',
		PRODUCT_IN_USE: 'Produk sudah pernah dipesan. Arsipkan saja, jangan dihapus.',
		VARIANT_NOT_FOUND: 'Varian tidak ditemukan.',
		VARIANT_SKU_TAKEN: 'SKU sudah dipakai varian lain.',
		VARIANT_BARCODE_TAKEN: 'Barcode sudah dipakai varian lain.',
		VARIANT_IN_USE: 'Varian sudah pernah dipesan. Nonaktifkan saja, jangan dihapus.',
		STOCK_BELOW_RESERVED: 'Stok tidak boleh kurang dari jumlah yang sedang dipesan.',
		INSUFFICIENT_STOCK: 'Stok tidak cukup. Stok tidak boleh minus.',
		BATCH_REQUIRED: 'Produk ini dilacak per batch: isi kode batch dan tanggal kedaluwarsa.',
		BATCH_EXPIRED: 'Batch ini sudah kedaluwarsa dan tidak bisa dijual.',
		BATCH_EXPIRY_MISMATCH: 'Kode batch ini sudah ada dengan tanggal kedaluwarsa lain.',
		COST_REQUIRED: 'Isi harga pokok (HPP) karena barang ini belum punya harga pokok.',
		COST_METHOD_LOCKED:
			'Metode HPP, pelacakan batch, dan satuan dasar terkunci karena stok sudah pernah bergerak.',
		DOCUMENT_NOT_FOUND: 'Dokumen tidak ditemukan.',
		DOCUMENT_NOT_DRAFT: 'Dokumen sudah diposting atau dibatalkan, jadi tidak bisa diubah.',
		DOCUMENT_NOT_POSTED: 'Dokumen belum diposting.',
		CASH_ACCOUNT_NOT_FOUND: 'Akun kas tidak ditemukan.',
		CASH_ACCOUNT_CODE_TAKEN: 'Kode akun kas sudah dipakai.',
		CASH_ACCOUNT_INACTIVE: 'Akun kas sedang nonaktif.',
		CASH_ACCOUNT_IN_USE:
			'Akun kas masih punya saldo atau akun sistem, jadi tidak bisa dinonaktifkan.',
		CASH_ACCOUNT_INSUFFICIENT: 'Saldo kas tidak cukup. Saldo kas tunai tidak boleh minus.',
		EXPENSE_CATEGORY_NOT_FOUND: 'Kategori biaya tidak ditemukan.',
		EXPENSE_CATEGORY_TAKEN: 'Kategori biaya dengan nama ini sudah ada.',
		PAYMENT_CHANNEL_NOT_FOUND: 'Metode pembayaran tidak ditemukan.',
		CLEARING_ITEM_TAKEN:
			'Ada transaksi yang sudah masuk pencairan lain. Muat ulang halaman lalu pilih lagi.',
		CLEARING_INVALID_AMOUNT:
			'Total pencairan harus lebih dari 0 dan tidak kurang dari potongannya.',
		REFUND_EXCEEDS_PAID: 'Refund melebihi uang yang masih diterima dari pesanan ini.',
		RECONCILIATION_DRAFT_EXISTS: 'Akun ini masih punya rekonsiliasi yang belum selesai.',
		RECONCILIATION_UNBALANCED: 'Selisihnya belum nol, jadi rekonsiliasi belum bisa diselesaikan.',
		RECONCILIATION_NOT_LATEST: 'Hanya rekonsiliasi terakhir akun ini yang bisa dibuka kembali.',
		ENTRY_RECONCILED:
			'Uang ini sudah dicentang di rekonsiliasi bank. Hapus centangnya, atau buka kembali rekonsiliasinya, dulu.',
		LEDGER_ACCOUNT_NOT_FOUND: 'Akun tidak ditemukan.',
		LEDGER_CODE_TAKEN: 'Kode akun sudah dipakai.',
		LEDGER_ACCOUNT_IN_USE:
			'Akun sudah dipakai, jadi tidak bisa dihapus, diganti jenisnya, atau dimatikan.',
		LEDGER_ACCOUNT_CONTROLLED:
			'Akun ini hanya diisi otomatis dari dokumennya, supaya selalu sama dengan buku kas, stok, dan hutang.',
		LEDGER_NOT_STARTED: 'Pembukuan belum dimulai. Atur tanggal mulainya di Pengaturan.',
		LEDGER_STARTED: 'Pembukuan sudah berjalan, jadi tanggal mulainya tidak bisa diubah.',
		LEDGER_UNBALANCED: 'Total debit dan kredit harus sama.',
		LEDGER_PERIOD_CLOSED: 'Tanggal itu ada di bulan yang pembukuannya sudah ditutup.',
		LEDGER_YEAR_BLOCKED: 'Tutup dulu semua bulan di tahun itu.',
		LEDGER_YEAR_CLOSED: 'Tahun ini sudah ditutup. Buka lagi tahunnya dulu.',
		LEDGER_CLOSE_BLOCKED: 'Bulan ini belum bisa ditutup. Selesaikan dulu daftar syaratnya.',
		LEDGER_ALREADY_REVERSED: 'Jurnal ini sudah dibalik.',
		LEDGER_JOURNAL_AUTOMATIC: 'Jurnal otomatis dikoreksi lewat dokumen asalnya.',

		SUPPLIER_NOT_FOUND: 'Supplier tidak ditemukan.',
		SUPPLIER_CODE_TAKEN: 'Kode supplier sudah dipakai.',
		SUPPLIER_INACTIVE: 'Supplier sedang nonaktif.',
		SUPPLIER_IN_USE: 'Supplier sudah dipakai di dokumen atau masih punya hutang.',
		PURCHASE_STOCK_USED:
			'Sebagian barang dari pembelian ini sudah terpakai, jadi pembelian tidak bisa di-void. Buat retur pembelian.',
		PURCHASE_HAS_PAYMENTS: 'Pembelian ini sudah dibayar. Void pembayarannya dulu.',
		STORE_SALE_HAS_RETURNS:
			'Sebagian barang penjualan ini sudah diretur, jadi tidak bisa di-void. Retur sisanya.',
		STORE_SALE_HAS_PAYMENTS: 'Penjualan ini sudah ada pelunasannya. Void pelunasannya dulu.',
		CUSTOMER_EXISTS: 'Nomor HP atau email ini sudah dipakai pelanggan lain.',
		CREDIT_NOT_ALLOWED: 'Pelanggan ini tidak boleh beli kredit.',
		ACCOUNT_SETUP_SENT:
			'Email ini sudah terdaftar di toko kami. Kami mengirim tautan ke email itu untuk melanjutkan akun Anda.',
		CREDIT_LIMIT_EXCEEDED: 'Penjualan ini membuat hutang pelanggan melewati batasnya.',
		RETURN_QTY_EXCEEDED: 'Jumlah retur melebihi sisa barang yang terjual.',
		PAYMENT_NOT_FOUND: 'Pembayaran tidak ditemukan.',
		PAYMENT_EXCEEDS_DEBT: 'Jumlah melebihi sisa hutang.',
		BRANCH_NOT_FOUND: 'Cabang tidak ditemukan.',
		BRANCH_CODE_TAKEN: 'Kode cabang sudah dipakai.',
		BRANCH_NOT_READY:
			'Cabang belum siap dibuka. Lengkapi alamat asal dan titik petanya, lalu pilih gudang onlinenya.',
		BRANCH_IN_USE:
			'Cabang belum bisa ditutup. Kantor pusat selalu buka, dan cabang lain harus kosong dari stok, pesanan berjalan, dan perjalanan kurir.',
		BRANCH_MISMATCH: 'Kurir, pesanan, dan perjalanan harus dari cabang yang sama.',
		BRANCH_CHANGED:
			'Barangmu sekarang dikirim dari cabang lain. Cek lagi pengiriman dan totalnya, lalu bayar.',

		WAREHOUSE_NOT_FOUND: 'Gudang tidak ditemukan.',
		WAREHOUSE_CODE_TAKEN: 'Kode gudang sudah dipakai.',
		WAREHOUSE_INACTIVE: 'Gudang ini nonaktif.',
		WAREHOUSE_NOT_EMPTY: 'Gudang masih menyimpan stok, atau sedang menjadi gudang online.',
		WAREHOUSE_HAS_RESERVATIONS:
			'Masih ada pesanan belum dibayar yang memesan stok di gudang online. Tunggu sampai dibayar, kedaluwarsa, atau dibatalkan.',
		UNIT_NOT_FOUND: 'Satuan tidak ditemukan.',
		UNIT_CODE_TAKEN: 'Kode satuan sudah dipakai.',
		UNIT_IN_USE: 'Satuan sedang dipakai, jadi tidak bisa diubah seperti itu.',
		IMAGE_INVALID: 'Gambar harus JPEG, PNG, atau WebP, maksimal 5 MB.',
		IMPORT_INVALID: 'File ini tidak bisa diimpor.',

		INVALID_CREDENTIALS: 'Email atau password salah.',
		EMAIL_TAKEN: 'Email ini sudah terdaftar. Silakan masuk.',
		TOO_MANY_ATTEMPTS: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
		LINK_INVALID: 'Tautan ini sudah dipakai atau kedaluwarsa.',
		MAIL_FAILED: 'Email gagal dikirim.',
		SETTINGS_SECRET_MISSING: 'Isi SETTINGS_SECRET di server dulu, baru kunci bisa disimpan.',
		STORAGE_REFUSED: 'Akun penyimpanan belum bisa dipakai. Buka pengaturannya, lalu tes koneksi.',
		STORAGE_FAILED: 'Penyimpanan file tidak merespons. Coba lagi sebentar lagi.',
		PROVIDER_IN_USE: 'Penyedia ini masih dipakai. Alihkan dulu pembagiannya ke penyedia lain.',
		EMAIL_NOT_FAILED: 'Hanya email yang gagal yang bisa dikirim ulang.',
		ADDRESS_NOT_FOUND: 'Alamat tidak ditemukan.',
		ADDRESS_PIN_REQUIRED: 'Alamat ini belum punya titik lokasi. Tandai dulu di peta.',
		ADDRESS_LIMIT_REACHED: 'Maksimal 20 alamat. Hapus salah satu dulu.',
		BANK_ACCOUNT_NOT_FOUND: 'Rekening tidak ditemukan.',
		BANK_ACCOUNT_LIMIT_REACHED: 'Maksimal 5 rekening. Hapus salah satu dulu.',
		BANK_ACCOUNT_EXISTS: 'Rekening ini sudah tersimpan.',
		REFUND_ACCOUNT_REQUIRED: 'Pesanan ini sudah dibayar. Isi dulu rekening tujuan refund.',
		REGION_NOT_FOUND: 'Wilayah tidak ditemukan.',
		OUT_OF_STOCK: 'Stok tidak cukup.',
		CART_FULL: 'Keranjang penuh (maksimal 50 produk). Hapus beberapa dulu.',
		CATALOG_MODE: 'Toko sedang tidak menerima pesanan lewat website.',
		REVIEW_NOT_FOUND: 'Ulasan tidak ditemukan.',
		REVIEW_NOT_ALLOWED: 'Ulasan belum bisa dikirim untuk pesanan ini.',
		BANNER_NOT_FOUND: 'Banner tidak ditemukan.',
		BANNER_LIMIT_REACHED: 'Maksimal 30 banner. Hapus banner lama dulu.',

		CART_EMPTY: 'Keranjang masih kosong.',
		CART_NOT_READY: 'Ada produk di keranjang yang stoknya berubah. Cek keranjang dulu.',
		PRICE_CHANGED: 'Total belanja berubah. Cek lagi sebelum membayar.',
		SHIPPING_UNAVAILABLE: 'Pengiriman ini tidak tersedia ke alamat tujuan. Pilih yang lain.',
		CUSTOMER_NOT_FOUND: 'Pelanggan tidak ditemukan.',
		START_NUMBER_USED: 'Nomor ini sudah dipakai dokumen lain. Naikkan nomor awalnya.',
		ORDER_NOT_FOUND: 'Pesanan tidak ditemukan.',
		ORDER_INVALID_TRANSITION: 'Status pesanan sudah berubah. Muat ulang halaman.',
		COD_UNAVAILABLE: 'Pesanan ini tidak bisa dibayar di tempat. Pilih metode bayar lain.',
		MARKETPLACE_NOT_CONNECTED: 'Toko ini tidak terhubung ke Shopee. Hubungkan lagi di Pengaturan.',
		MARKETPLACE_REFUSED: 'Shopee menolak permintaan ini.',
		MARKETPLACE_UNREACHABLE: 'Shopee tidak bisa dihubungi. Coba lagi sebentar lagi.',
		MARKETPLACE_NO_RETURN: 'Tidak ada barang dari pesanan ini yang bisa dicatat kembali.',
		MARKETPLACE_ENTRY_BOOKED: 'Mutasi ini sudah tercatat.',
		TRANSFER_UNDER_REVIEW: 'Transfer pesanan ini sedang dicek toko. Tunggu hasilnya dulu.',
		COD_UNPAID: 'Pesanan ini belum dibayar. Terima pembayarannya dulu.',
		COD_PAID: 'Pesanan ini sudah lunas. Jangan terima uang tunai.',
		ORDER_IN_TRIP: 'Pesanan ini sudah ada di perjalanan lain.',
		ORDER_NOT_DELIVERABLE: 'Pesanan ini belum siap atau tidak bisa diantar.',
		TRIP_NOT_FOUND: 'Perjalanan tidak ditemukan.',
		TRIP_INVALID_STATE: 'Status perjalanan sudah berubah. Muat ulang halaman.',
		DRIVER_NOT_FOUND: 'Kurir tidak ditemukan.',
		DRIVER_EXISTS: 'Pengguna ini sudah terdaftar sebagai kurir.',
		DRIVER_INACTIVE: 'Kurir ini sedang nonaktif.',
		CANCEL_REQUEST_PENDING: 'Pembeli meminta batal. Setujui atau tolak dulu permintaannya.',
		CANCEL_REQUEST_REJECTED: 'Penjual sudah menolak pembatalan pesanan ini.',
		ORDER_EXPIRED: 'Batas waktu pembayaran sudah lewat.',
		IDEMPOTENCY_CONFLICT: 'Pesanan ini sedang diproses. Tunggu sebentar.',
		COURIER_UNAVAILABLE:
			'Layanan kurir belum menjawab. Tunggu satu menit, lalu coba lagi. Kurir tidak akan terpanggil dua kali.',
		COURIER_REFUSED: 'Layanan kurir menolak',
		COURIER_BOOKED: 'Kurir sudah dipanggil untuk pesanan ini. Batalkan kurirnya dulu.',
		COURIER_NOT_BOOKABLE:
			'Kurir ini tidak bisa dipanggil dari sini. Periksa penyedia dan alamat asal di Pengaturan > Pengiriman, atau kirim dengan resi manual.',
		PAYMENT_UNAVAILABLE: 'Pembayaran sedang tidak bisa dibuka. Coba lagi sebentar lagi.',
		PAYMENT_SIGNATURE_INVALID: 'Notifikasi pembayaran tidak sah.',
		SHIPPING_SIGNATURE_INVALID: 'Notifikasi pengiriman tidak sah.',
		PAYMENT_AMOUNT_MISMATCH: 'Jumlah pembayaran tidak sesuai.',

		FLASH_SALE_NOT_FOUND: 'Flash sale tidak ditemukan.',
		FLASH_SALE_OVERLAP: 'Jadwalnya bentrok dengan flash sale lain yang aktif.',
		FLASH_SALE_LOCKED: 'Bagian ini tidak bisa diubah karena flash sale sudah berjalan.',
		FLASH_SALE_IN_USE: 'Flash sale ini sudah punya pesanan. Nonaktifkan saja.',
		FLASH_SALE_SOLD_OUT: 'Kuota harga flash sale baru saja habis. Cek keranjang lagi.',
		FLASH_SALE_LIMIT_EXCEEDED: 'Jumlahnya melebihi batas harga flash sale.',
		FLASH_SALE_LOGIN_REQUIRED: 'Masuk dulu untuk membeli produk flash sale ini.',

		PROMOTION_NOT_FOUND: 'Promosi tidak ditemukan.',
		PROMOTION_IN_USE: 'Promosi ini sudah dipakai pesanan. Akhiri saja.',
		PROMOTION_INVALID_STATUS: 'Status promosi ini tidak mengizinkan tindakan itu.',
		PROMOTION_USED_UP: 'Kuota promo baru saja habis. Cek total yang baru.',
		VOUCHER_NOT_FOUND: 'Kode voucher tidak ditemukan.',
		VOUCHER_CODE_TAKEN: 'Kode voucher ini sudah dipakai.',
		VOUCHER_IN_USE: 'Kode ini sudah dipakai pesanan. Nonaktifkan saja.',
		VOUCHER_NOT_USABLE: 'Voucher ini tidak bisa kamu pakai.',

		USER_NOT_FOUND: 'Pengguna tidak ditemukan.',
		ROLE_NOT_FOUND: 'Role tidak ditemukan.',
		ROLE_NAME_TAKEN: 'Nama role ini sudah dipakai.',
		ROLE_IN_USE: 'Role ini masih dipakai pengguna. Pindahkan mereka ke role lain dulu.',
		ROLE_LOCKED:
			'Role bawaan tidak bisa dihapus atau diganti namanya, dan Owner tidak bisa diubah.',
		OWN_ACCOUNT: 'Anda tidak bisa mengubah role atau menonaktifkan akun Anda sendiri.',
		PRIVILEGE_TOO_HIGH: 'Anda tidak bisa memberi atau mengubah hak yang tidak Anda punya.',
		DEMO_ACCOUNT: 'Akun demo tidak bisa melakukan ini.'
	},
	en: {
		INVALID_REQUEST: 'Invalid request.',
		VALIDATION_FAILED: 'Some of the data is not valid.',
		INTERNAL_ERROR: 'Something went wrong on the server. Please try again later.',
		UNAUTHORIZED: 'Your session has ended. Please sign in again.',
		FORBIDDEN: 'You are not allowed to do this.',
		NOT_FOUND: 'Not found.',
		NETWORK_ERROR: 'Cannot reach the server.',
		UNKNOWN: 'Something went wrong.',

		DATA_BUSY:
			'Another backup or deletion is running, or the store is too busy. Try again shortly.',
		BACKUP_FAILED: 'The backup could not be made. Check the disk space and the server log.',
		BACKUP_NOT_FOUND: 'Backup file not found.',

		CATEGORY_NOT_FOUND: 'Category not found.',
		CATEGORY_SLUG_TAKEN: 'This category slug is already used.',
		CATEGORY_IN_USE: 'The category still has sub-categories or products, so it cannot be deleted.',

		PRODUCT_NOT_FOUND: 'Product not found.',
		PRODUCT_SLUG_TAKEN: 'This product slug is already used.',
		PRODUCT_IN_USE: 'This product has been ordered. Archive it instead of deleting it.',
		VARIANT_NOT_FOUND: 'Variant not found.',
		VARIANT_SKU_TAKEN: 'This SKU is used by another variant.',
		VARIANT_BARCODE_TAKEN: 'This barcode is used by another variant.',
		VARIANT_IN_USE: 'This variant has been ordered. Deactivate it instead of deleting it.',
		STOCK_BELOW_RESERVED: 'Stock cannot go below the quantity already reserved.',
		INSUFFICIENT_STOCK: 'Not enough stock. Stock cannot go below zero.',
		BATCH_REQUIRED: 'This product is tracked by batch: enter a batch code and expiry date.',
		BATCH_EXPIRED: 'This batch has expired and cannot be sold.',
		BATCH_EXPIRY_MISMATCH: 'This batch code already exists with another expiry date.',
		COST_REQUIRED: 'Enter a cost price: this item has no cost yet.',
		COST_METHOD_LOCKED:
			'Cost method, batch tracking and base unit are locked once stock has moved.',
		DOCUMENT_NOT_FOUND: 'Document not found.',
		DOCUMENT_NOT_DRAFT: 'The document is posted or cancelled and can no longer change.',
		DOCUMENT_NOT_POSTED: 'The document is not posted yet.',
		CASH_ACCOUNT_NOT_FOUND: 'Cash account not found.',
		CASH_ACCOUNT_CODE_TAKEN: 'Cash account code already used.',
		CASH_ACCOUNT_INACTIVE: 'The cash account is inactive.',
		CASH_ACCOUNT_IN_USE:
			'The account still has a balance or is a system account, so it cannot be turned off.',
		CASH_ACCOUNT_INSUFFICIENT: 'Not enough balance. A cash account cannot go below zero.',
		EXPENSE_CATEGORY_NOT_FOUND: 'Expense category not found.',
		EXPENSE_CATEGORY_TAKEN: 'An expense category with this name already exists.',
		PAYMENT_CHANNEL_NOT_FOUND: 'Payment method not found.',
		CLEARING_ITEM_TAKEN: 'An item is already in another payout. Reload the page and choose again.',
		CLEARING_INVALID_AMOUNT: 'The payout must be above 0 and at least its fee.',
		REFUND_EXCEEDS_PAID: 'The refund is more than this order still holds.',
		RECONCILIATION_DRAFT_EXISTS: 'This account already has an open reconciliation.',
		RECONCILIATION_UNBALANCED: 'The difference is not zero yet, so it cannot be completed.',
		RECONCILIATION_NOT_LATEST: 'Only the latest reconciliation of the account can be reopened.',
		ENTRY_RECONCILED:
			'This money is ticked in a bank reconciliation. Untick it, or reopen the reconciliation, first.',
		LEDGER_ACCOUNT_NOT_FOUND: 'Account not found.',
		LEDGER_CODE_TAKEN: 'This account code is already in use.',
		LEDGER_ACCOUNT_IN_USE:
			'The account is in use, so it cannot be deleted, change type or be switched off.',
		LEDGER_ACCOUNT_CONTROLLED:
			'Only documents post to this account, so it always matches the cash, stock and supplier books.',
		LEDGER_NOT_STARTED: 'Bookkeeping has not started. Set its start date in Settings.',
		LEDGER_STARTED: 'Bookkeeping is running, so its start date can no longer change.',
		LEDGER_UNBALANCED: 'Total debits and credits must be equal.',
		LEDGER_PERIOD_CLOSED: 'That date is in a month whose books are closed.',
		LEDGER_YEAR_BLOCKED: 'Close every month of that year first.',
		LEDGER_YEAR_CLOSED: 'This year is closed. Reopen the year first.',
		LEDGER_CLOSE_BLOCKED: 'This month cannot be closed yet. Finish its checklist first.',
		LEDGER_ALREADY_REVERSED: 'This journal has already been reversed.',
		LEDGER_JOURNAL_AUTOMATIC: 'Correct an automatic journal through its document.',

		SUPPLIER_NOT_FOUND: 'Supplier not found.',
		SUPPLIER_CODE_TAKEN: 'Supplier code already used.',
		SUPPLIER_INACTIVE: 'The supplier is inactive.',
		SUPPLIER_IN_USE: 'The supplier is used on documents or still has debt.',
		PURCHASE_STOCK_USED:
			'Some goods from this purchase were already used, so it cannot be voided. Make a purchase return.',
		PURCHASE_HAS_PAYMENTS: 'This purchase has payments. Void them first.',
		STORE_SALE_HAS_RETURNS:
			'Some goods of this sale were returned, so it cannot be voided. Return the rest.',
		STORE_SALE_HAS_PAYMENTS: 'This credit sale has payments. Void them first.',
		CUSTOMER_EXISTS: 'Another customer has this phone number or email.',
		CREDIT_NOT_ALLOWED: 'This customer may not buy on credit.',
		ACCOUNT_SETUP_SENT:
			'Our stores already know this email. We sent it a link to finish your account.',
		CREDIT_LIMIT_EXCEEDED: 'This sale would take the customer over their credit limit.',
		RETURN_QTY_EXCEEDED: 'More is returned than what is left of the goods sold.',
		PAYMENT_NOT_FOUND: 'Payment not found.',
		PAYMENT_EXCEEDS_DEBT: 'The amount is more than the remaining debt.',
		BRANCH_NOT_FOUND: 'Branch not found.',
		BRANCH_CODE_TAKEN: 'Branch code already used.',
		BRANCH_NOT_READY:
			'The branch cannot open yet. Set its shipping address with a map pin, then choose its online warehouse.',
		BRANCH_IN_USE:
			'The branch cannot close yet. The head office is always open; another branch must have no stock, open orders or driver trips.',
		BRANCH_MISMATCH: 'The driver, orders and trip must belong to the same branch.',
		BRANCH_CHANGED:
			'Your items now ship from another branch. Check the delivery and the total, then pay.',

		WAREHOUSE_NOT_FOUND: 'Warehouse not found.',
		WAREHOUSE_CODE_TAKEN: 'Warehouse code already used.',
		WAREHOUSE_INACTIVE: 'This warehouse is switched off.',
		WAREHOUSE_NOT_EMPTY: 'The warehouse still holds stock, or it is the online warehouse.',
		WAREHOUSE_HAS_RESERVATIONS:
			'Unpaid orders still hold stock in the online warehouse. Wait until they are paid, expire or are cancelled.',
		UNIT_NOT_FOUND: 'Unit not found.',
		UNIT_CODE_TAKEN: 'Unit code already used.',
		UNIT_IN_USE: 'The unit is in use and cannot change like that.',
		IMAGE_INVALID: 'Images must be JPEG, PNG or WebP, up to 5 MB.',
		IMPORT_INVALID: 'This file cannot be imported.',

		INVALID_CREDENTIALS: 'Incorrect email or password.',
		EMAIL_TAKEN: 'This email is already registered. Please sign in.',
		TOO_MANY_ATTEMPTS: 'Too many attempts. Please try again in a few minutes.',
		LINK_INVALID: 'This link was already used or has expired.',
		MAIL_FAILED: 'The email could not be sent.',
		SETTINGS_SECRET_MISSING: 'Set SETTINGS_SECRET on the server before saving keys.',
		STORAGE_REFUSED:
			'The storage account does not work yet. Open its settings and test the connection.',
		STORAGE_FAILED: 'File storage is not responding. Try again shortly.',
		PROVIDER_IN_USE: 'This provider is still in use. Route its services to another one first.',
		EMAIL_NOT_FAILED: 'Only a failed email can be sent again.',
		ADDRESS_NOT_FOUND: 'Address not found.',
		ADDRESS_PIN_REQUIRED: 'This address has no map pin yet. Pin it on the map first.',
		ADDRESS_LIMIT_REACHED: 'You can save up to 20 addresses. Delete one first.',
		BANK_ACCOUNT_NOT_FOUND: 'Bank account not found.',
		BANK_ACCOUNT_LIMIT_REACHED: 'You can save up to 5 bank accounts. Delete one first.',
		BANK_ACCOUNT_EXISTS: 'This bank account is already saved.',
		REFUND_ACCOUNT_REQUIRED: 'This order is paid. A bank account for the refund is needed first.',
		REGION_NOT_FOUND: 'Region not found.',
		OUT_OF_STOCK: 'Not enough stock.',
		CART_FULL: 'Your cart is full (up to 50 products). Remove some first.',
		CATALOG_MODE: 'The store is not taking orders on the website.',
		REVIEW_NOT_FOUND: 'Review not found.',
		REVIEW_NOT_ALLOWED: 'This order cannot be reviewed right now.',
		BANNER_NOT_FOUND: 'Banner not found.',
		BANNER_LIMIT_REACHED: 'Up to 30 banners. Delete an old one first.',

		CART_EMPTY: 'Your cart is empty.',
		CART_NOT_READY: 'Stock changed for something in your cart. Please check your cart.',
		PRICE_CHANGED: 'Your total has changed. Please check it before paying.',
		SHIPPING_UNAVAILABLE: 'This delivery option is not available for the address. Pick another.',
		CUSTOMER_NOT_FOUND: 'Customer not found.',
		START_NUMBER_USED: 'Other documents already use this number. Raise the start number.',
		ORDER_NOT_FOUND: 'Order not found.',
		ORDER_INVALID_TRANSITION: 'The order status has changed. Please reload the page.',
		COD_UNAVAILABLE: 'This order cannot be paid on delivery. Choose another payment method.',
		MARKETPLACE_NOT_CONNECTED:
			'This shop is not connected to Shopee. Connect it again in Settings.',
		MARKETPLACE_REFUSED: 'Shopee refused this request.',
		MARKETPLACE_UNREACHABLE: 'Shopee cannot be reached. Try again in a moment.',
		MARKETPLACE_NO_RETURN: 'This order has no goods that can be taken back.',
		MARKETPLACE_ENTRY_BOOKED: 'This change is in the books already.',
		TRANSFER_UNDER_REVIEW:
			'The store is checking the transfer of this order. Wait for the result first.',
		COD_UNPAID: 'This order has not been paid yet. Take the payment first.',
		COD_PAID: 'This order is already paid. Do not take any cash.',
		ORDER_IN_TRIP: 'This order is already on another trip.',
		ORDER_NOT_DELIVERABLE: 'This order is not ready or cannot be delivered.',
		TRIP_NOT_FOUND: 'Trip not found.',
		TRIP_INVALID_STATE: 'The trip has changed. Please reload the page.',
		DRIVER_NOT_FOUND: 'Driver not found.',
		DRIVER_EXISTS: 'This user is already a driver.',
		DRIVER_INACTIVE: 'This driver is inactive.',
		CANCEL_REQUEST_PENDING: 'The buyer asked to cancel. Approve or reject the request first.',
		CANCEL_REQUEST_REJECTED: 'The seller already declined to cancel this order.',
		ORDER_EXPIRED: 'The payment deadline has passed.',
		IDEMPOTENCY_CONFLICT: 'This order is still being placed. Please wait a moment.',
		COURIER_UNAVAILABLE:
			'The courier service has not answered. Wait a minute and try again. It will not be booked twice.',
		COURIER_REFUSED: 'The courier service refused',
		COURIER_BOOKED: 'A courier is already booked for this order. Cancel the courier first.',
		COURIER_NOT_BOOKABLE:
			'This courier cannot be booked from here. Check the provider and origin address in Settings > Shipping, or ship with your own tracking number.',
		PAYMENT_UNAVAILABLE: 'Payment cannot be opened right now. Please try again shortly.',
		PAYMENT_SIGNATURE_INVALID: 'The payment notification is not valid.',
		SHIPPING_SIGNATURE_INVALID: 'The shipping notification is not valid.',
		PAYMENT_AMOUNT_MISMATCH: 'The payment amount does not match.',

		FLASH_SALE_NOT_FOUND: 'Flash sale not found.',
		FLASH_SALE_OVERLAP: 'The schedule clashes with another active flash sale.',
		FLASH_SALE_LOCKED: 'This cannot change because the flash sale has started.',
		FLASH_SALE_IN_USE: 'This flash sale has orders. Switch it off instead.',
		FLASH_SALE_SOLD_OUT: 'The flash sale quota just ran out. Please check your cart.',
		FLASH_SALE_LIMIT_EXCEEDED: 'That is more than the flash sale allows.',
		FLASH_SALE_LOGIN_REQUIRED: 'Sign in to buy this flash sale item.',

		PROMOTION_NOT_FOUND: 'Promotion not found.',
		PROMOTION_IN_USE: 'Orders used this promotion. End it instead.',
		PROMOTION_INVALID_STATUS: 'The status of this promotion does not allow that.',
		PROMOTION_USED_UP: 'A promo just ran out. Please check the new total.',
		VOUCHER_NOT_FOUND: 'Voucher code not found.',
		VOUCHER_CODE_TAKEN: 'This voucher code already exists.',
		VOUCHER_IN_USE: 'Orders used this code. Switch it off instead.',
		VOUCHER_NOT_USABLE: 'You cannot use this voucher.',

		USER_NOT_FOUND: 'User not found.',
		ROLE_NOT_FOUND: 'Role not found.',
		ROLE_NAME_TAKEN: 'This role name is already used.',
		ROLE_IN_USE: 'Some users still have this role. Move them to another role first.',
		ROLE_LOCKED: 'A built-in role cannot be deleted or renamed, and Owner cannot change.',
		OWN_ACCOUNT: 'You cannot change your own role or deactivate your own account.',
		PRIVILEGE_TOO_HIGH: 'You cannot grant or change access that you do not have yourself.',
		DEMO_ACCOUNT: 'A demo account cannot do this.'
	}
};

export class ApiError extends Error {
	readonly status: number;
	readonly code: string;
	readonly details: Record<string, string> | undefined;

	constructor(status: number, code: string, message: string, details?: Record<string, string>) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
		this.details = details;
	}
}

/** User-facing text in locale for any error thrown by the client. */
export function errorMessage(e: unknown, locale: Locale = 'id'): string {
	if (!(e instanceof ApiError)) return ERROR_MESSAGES[locale].UNKNOWN;
	const text = codeMessage(e.code, locale);
	// Only the courier service or Shopee knows why, e.g. that a balance ran out.
	return ['COURIER_REFUSED', 'MARKETPLACE_REFUSED'].includes(e.code) && e.details?.reason
		? `${text.replace(/\.$/, '')}: ${e.details.reason}`
		: text;
}

/** User-facing text for an error code, e.g. one a form action passed to its page. */
export function codeMessage(code: string, locale: Locale = 'id'): string {
	const messages = ERROR_MESSAGES[locale];
	return messages[code] ?? messages.INTERNAL_ERROR;
}

/**
 * Field errors from a VALIDATION_FAILED or conflict answer, keyed by the
 * server's field path such as "name" or "variants[1].sku".
 */
export function fieldErrors(e: unknown): Record<string, string> {
	return e instanceof ApiError && e.details ? e.details : {};
}
