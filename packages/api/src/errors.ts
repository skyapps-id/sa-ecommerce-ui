/**
 * The server answers with English messages; the UI shows text by error code
 * (server RFC 0002). Add a line here for every new code in apperror/codes.go.
 */
export const ERROR_MESSAGES: Record<string, string> = {
	INVALID_REQUEST: 'Permintaan tidak valid.',
	VALIDATION_FAILED: 'Data yang dikirim belum benar.',
	INTERNAL_ERROR: 'Terjadi kesalahan di server. Coba lagi nanti.',
	UNAUTHORIZED: 'Sesi berakhir. Silakan masuk lagi.',
	FORBIDDEN: 'Anda tidak punya akses untuk tindakan ini.',
	NOT_FOUND: 'Data tidak ditemukan.',
	NETWORK_ERROR: 'Tidak dapat terhubung ke server.',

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
	IMAGE_INVALID: 'Gambar harus JPEG, PNG, atau WebP, maksimal 5 MB.'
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

/** User-facing text for any error thrown by the client. */
export function errorMessage(e: unknown, fallback = 'Terjadi kesalahan.'): string {
	return e instanceof ApiError ? e.message : fallback;
}

/**
 * Field errors from a VALIDATION_FAILED or conflict answer, keyed by the
 * server's field path such as "name" or "variants[1].sku".
 */
export function fieldErrors(e: unknown): Record<string, string> {
	return e instanceof ApiError && e.details ? e.details : {};
}
