import { defineParams } from '@sveltejs/kit/params';

// [[lang=lang]] matches the prefix of every language but the default one
// (server RFC 0005 L2); Indonesian has no prefix.
export const params = defineParams({
	lang: (param) => (param === 'en' ? param : undefined)
});
