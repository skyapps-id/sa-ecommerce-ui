import { DEFAULT_THEME_COLOR } from '@sa-ecommerce/api';
import type { StoreProfile, StoreSeo } from '@sa-ecommerce/api';
import type { Messages } from './i18n/index';

/** Form values: like the API's, with the English texts always present. */
export type ProfileForm = Omit<StoreProfile, 'translations'> & {
	translations: { en: { tagline: string; description: string; hours: string } };
};
export type SeoForm = Omit<StoreSeo, 'translations'> & {
	translations: { en: { title: string; description: string } };
};

export function profileForm(p: StoreProfile): ProfileForm {
	return {
		...p,
		translations: {
			en: { tagline: '', description: '', hours: '', ...p.translations.en }
		}
	};
}

export function seoForm(s: StoreSeo): SeoForm {
	return { ...s, translations: { en: { title: '', description: '', ...s.translations.en } } };
}

/** What to tell the admin about a field the server refused. */
export function storeError(
	key: string,
	reason: string,
	m: Messages['storeSettings']['errors']
): string {
	if (reason.includes('at most') && reason.includes('characters')) return m.tooLong;
	switch (key) {
		case 'name':
			return m.name;
		case 'email':
			return m.email;
		case 'phone':
		case 'whatsapp':
			return m.phone;
		case 'instagram':
		case 'facebook':
		case 'tiktok':
		case 'youtube':
			return m.social;
		case 'google_verification':
			return m.verification;
		case 'purchase_tax_rate':
			return m.taxRate;
	}
	return reason;
}

/** What Google is likely to show for the home page: long texts are cut. */
export function searchPreview(
	seo: { title: string; description: string },
	profile: { name: string; tagline: string; description: string }
): { title: string; description: string } {
	const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
	const name = profile.name.trim();
	const tagline = profile.tagline.trim();
	return {
		title: cut(seo.title.trim() || (tagline ? `${name} — ${tagline}` : name), 60),
		description: cut(seo.description.trim() || profile.description.trim() || tagline, 160)
	};
}

/** Ready-made store colours; the first is the built-in one. */
export const THEME_PRESETS = [
	{ key: 'indigo', hex: DEFAULT_THEME_COLOR },
	{ key: 'blue', hex: '#1d4ed8' },
	{ key: 'teal', hex: '#0f766e' },
	{ key: 'green', hex: '#15803d' },
	{ key: 'yellow', hex: '#facc15' },
	{ key: 'orange', hex: '#f97316' },
	{ key: 'red', hex: '#c81e1e' },
	{ key: 'pink', hex: '#be185d' },
	{ key: 'purple', hex: '#7e22ce' },
	{ key: 'black', hex: '#18181b' }
] as const;
