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

		CATEGORY_NOT_FOUND: 'Kategori tidak ditemukan.',
		CATEGORY_SLUG_TAKEN: 'Slug kategori sudah dipakai.',
		CATEGORY_IN_USE: 'Kategori masih punya sub-kategori atau produk, jadi tidak bisa dihapus.',

		PRODUCT_NOT_FOUND: 'Produk tidak ditemukan.',
		PRODUCT_SLUG_TAKEN: 'Slug produk sudah dipakai.',
		PRODUCT_IN_USE: 'Produk sudah pernah dipesan. Arsipkan saja, jangan dihapus.',
		VARIANT_NOT_FOUND: 'Varian tidak ditemukan.',
		VARIANT_SKU_TAKEN: 'SKU sudah dipakai varian lain.',
		VARIANT_IN_USE: 'Varian sudah pernah dipesan. Nonaktifkan saja, jangan dihapus.',
		STOCK_BELOW_RESERVED: 'Stok tidak boleh kurang dari jumlah yang sedang dipesan.',
		IMAGE_INVALID: 'Gambar harus JPEG, PNG, atau WebP, maksimal 5 MB.',

		INVALID_CREDENTIALS: 'Email atau password salah.',
		EMAIL_TAKEN: 'Email ini sudah terdaftar. Silakan masuk.',
		TOO_MANY_ATTEMPTS: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
		ADDRESS_NOT_FOUND: 'Alamat tidak ditemukan.',
		ADDRESS_PIN_REQUIRED: 'Alamat ini belum punya titik lokasi. Tandai dulu di peta.',
		ADDRESS_LIMIT_REACHED: 'Maksimal 20 alamat. Hapus salah satu dulu.',
		REGION_NOT_FOUND: 'Wilayah tidak ditemukan.',
		OUT_OF_STOCK: 'Stok tidak cukup.',
		CART_FULL: 'Keranjang penuh (maksimal 50 produk). Hapus beberapa dulu.',
		BANNER_NOT_FOUND: 'Banner tidak ditemukan.',
		BANNER_LIMIT_REACHED: 'Maksimal 30 banner. Hapus banner lama dulu.',

		CART_EMPTY: 'Keranjang masih kosong.',
		CART_NOT_READY: 'Ada produk di keranjang yang stoknya berubah. Cek keranjang dulu.',
		PRICE_CHANGED: 'Total belanja berubah. Cek lagi sebelum membayar.',
		SHIPPING_UNAVAILABLE: 'Pengiriman ini tidak tersedia ke alamat tujuan. Pilih yang lain.',
		ORDER_NOT_FOUND: 'Pesanan tidak ditemukan.',
		ORDER_INVALID_TRANSITION: 'Status pesanan sudah berubah. Muat ulang halaman.',
		ORDER_EXPIRED: 'Batas waktu pembayaran sudah lewat.',
		IDEMPOTENCY_CONFLICT: 'Pesanan ini sedang diproses. Tunggu sebentar.',
		PAYMENT_UNAVAILABLE: 'Pembayaran sedang tidak bisa dibuka. Coba lagi sebentar lagi.',
		PAYMENT_SIGNATURE_INVALID: 'Notifikasi pembayaran tidak sah.',
		PAYMENT_AMOUNT_MISMATCH: 'Jumlah pembayaran tidak sesuai.',

		FLASH_SALE_NOT_FOUND: 'Flash sale tidak ditemukan.',
		FLASH_SALE_OVERLAP: 'Jadwalnya bentrok dengan flash sale lain yang aktif.',
		FLASH_SALE_LOCKED: 'Bagian ini tidak bisa diubah karena flash sale sudah berjalan.',
		FLASH_SALE_IN_USE: 'Flash sale ini sudah punya pesanan. Nonaktifkan saja.',
		FLASH_SALE_SOLD_OUT: 'Kuota harga flash sale baru saja habis. Cek keranjang lagi.',
		FLASH_SALE_LIMIT_EXCEEDED: 'Jumlahnya melebihi batas harga flash sale.',
		FLASH_SALE_LOGIN_REQUIRED: 'Masuk dulu untuk membeli produk flash sale ini.'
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

		CATEGORY_NOT_FOUND: 'Category not found.',
		CATEGORY_SLUG_TAKEN: 'This category slug is already used.',
		CATEGORY_IN_USE: 'The category still has sub-categories or products, so it cannot be deleted.',

		PRODUCT_NOT_FOUND: 'Product not found.',
		PRODUCT_SLUG_TAKEN: 'This product slug is already used.',
		PRODUCT_IN_USE: 'This product has been ordered. Archive it instead of deleting it.',
		VARIANT_NOT_FOUND: 'Variant not found.',
		VARIANT_SKU_TAKEN: 'This SKU is used by another variant.',
		VARIANT_IN_USE: 'This variant has been ordered. Deactivate it instead of deleting it.',
		STOCK_BELOW_RESERVED: 'Stock cannot go below the quantity already reserved.',
		IMAGE_INVALID: 'Images must be JPEG, PNG or WebP, up to 5 MB.',

		INVALID_CREDENTIALS: 'Incorrect email or password.',
		EMAIL_TAKEN: 'This email is already registered. Please sign in.',
		TOO_MANY_ATTEMPTS: 'Too many attempts. Please try again in a few minutes.',
		ADDRESS_NOT_FOUND: 'Address not found.',
		ADDRESS_PIN_REQUIRED: 'This address has no map pin yet. Pin it on the map first.',
		ADDRESS_LIMIT_REACHED: 'You can save up to 20 addresses. Delete one first.',
		REGION_NOT_FOUND: 'Region not found.',
		OUT_OF_STOCK: 'Not enough stock.',
		CART_FULL: 'Your cart is full (up to 50 products). Remove some first.',
		BANNER_NOT_FOUND: 'Banner not found.',
		BANNER_LIMIT_REACHED: 'Up to 30 banners. Delete an old one first.',

		CART_EMPTY: 'Your cart is empty.',
		CART_NOT_READY: 'Stock changed for something in your cart. Please check your cart.',
		PRICE_CHANGED: 'Your total has changed. Please check it before paying.',
		SHIPPING_UNAVAILABLE: 'This delivery option is not available for the address. Pick another.',
		ORDER_NOT_FOUND: 'Order not found.',
		ORDER_INVALID_TRANSITION: 'The order status has changed. Please reload the page.',
		ORDER_EXPIRED: 'The payment deadline has passed.',
		IDEMPOTENCY_CONFLICT: 'This order is still being placed. Please wait a moment.',
		PAYMENT_UNAVAILABLE: 'Payment cannot be opened right now. Please try again shortly.',
		PAYMENT_SIGNATURE_INVALID: 'The payment notification is not valid.',
		PAYMENT_AMOUNT_MISMATCH: 'The payment amount does not match.',

		FLASH_SALE_NOT_FOUND: 'Flash sale not found.',
		FLASH_SALE_OVERLAP: 'The schedule clashes with another active flash sale.',
		FLASH_SALE_LOCKED: 'This cannot change because the flash sale has started.',
		FLASH_SALE_IN_USE: 'This flash sale has orders. Switch it off instead.',
		FLASH_SALE_SOLD_OUT: 'The flash sale quota just ran out. Please check your cart.',
		FLASH_SALE_LIMIT_EXCEEDED: 'That is more than the flash sale allows.',
		FLASH_SALE_LOGIN_REQUIRED: 'Sign in to buy this flash sale item.'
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
	return codeMessage(e.code, locale);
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
