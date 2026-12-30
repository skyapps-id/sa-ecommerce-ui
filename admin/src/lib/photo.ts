/** Longest side of a proof photo: enough to recognise a door, quick on mobile data. */
const MAX_SIDE = 1280;

/** A phone camera's photo made small enough to send; throws when it is no image. */
export async function shrinkPhoto(file: File): Promise<File> {
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(bitmap.width * scale));
	canvas.height = Math.max(1, Math.round(bitmap.height * scale));
	canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.8));
	if (!blob) throw new Error('not an image');
	return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}
