/** Under the form limit of the store's own server (512 KB with the other fields). */
const MAX_BYTES = 400_000;

/** A photo or screenshot made small enough to send but still readable; throws when it is no image. */
export async function shrinkPhoto(file: File): Promise<File> {
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	const canvas = document.createElement('canvas');
	try {
		for (let side = 1600, quality = 0.85; ; side *= 0.8, quality = Math.max(0.5, quality - 0.1)) {
			const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
			canvas.width = Math.max(1, Math.round(bitmap.width * scale));
			canvas.height = Math.max(1, Math.round(bitmap.height * scale));
			const ctx = canvas.getContext('2d')!;
			// JPEG has no transparency: without this it turns black.
			ctx.fillStyle = '#fff';
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
			const blob = await new Promise<Blob | null>((done) =>
				canvas.toBlob(done, 'image/jpeg', quality)
			);
			if (!blob) throw new Error('not an image');
			if (blob.size <= MAX_BYTES || side < 300) {
				return new File([blob], 'bukti.jpg', { type: 'image/jpeg' });
			}
		}
	} finally {
		bitmap.close();
	}
}
