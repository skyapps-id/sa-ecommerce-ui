/** The server takes 8 to 72 characters. */
export const MIN_PASSWORD = 8;

/** A password to hand over: easy to read out, without look-alikes such as 0 and O. */
export function randomPassword(length = 12): string {
	const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
	// Bytes past the last whole round would favour the first letters.
	const limit = 256 - (256 % letters.length);
	let out = '';
	while (out.length < length) {
		for (const b of crypto.getRandomValues(new Uint8Array(length))) {
			if (b < limit && out.length < length) out += letters[b % letters.length];
		}
	}
	return out;
}
