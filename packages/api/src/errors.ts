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
	CATEGORY_IN_USE: 'Kategori masih punya sub-kategori atau produk, jadi tidak bisa dihapus.'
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
