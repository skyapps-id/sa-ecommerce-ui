import type { PublicStore } from '@sa-ecommerce/api';

/** "0812…" or "+62812…" as a wa.me link, which wants the country code without "+". */
export function whatsappUrl(phone: string): string {
	const digits = phone.replace(/\D/g, '');
	return `https://wa.me/${digits.startsWith('0') ? `62${digits.slice(1)}` : digits}`;
}

export function socialLinks(s: PublicStore): { label: string; url: string }[] {
	return [
		{ label: 'Instagram', url: s.instagram },
		{ label: 'Facebook', url: s.facebook },
		{ label: 'TikTok', url: s.tiktok },
		{ label: 'YouTube', url: s.youtube }
	].filter((l) => l.url);
}

/** The home page's <title>. */
export function homeTitle(s: PublicStore): string {
	return s.seo.title || (s.tagline ? `${s.name} — ${s.tagline}` : s.name);
}

/** schema.org Organization: only what the store has filled in. */
export function organizationLd(s: PublicStore, siteUrl: string): Record<string, unknown> {
	const sameAs = socialLinks(s).map((l) => l.url);
	const phone = s.phone || s.whatsapp;
	return {
		'@type': 'Organization',
		name: s.name,
		url: `${siteUrl}/`,
		...(s.logo_url || s.icon_url ? { logo: s.logo_url || s.icon_url } : {}),
		...(s.description ? { description: s.description } : {}),
		...(s.email ? { email: s.email } : {}),
		...(phone ? { telephone: phone } : {}),
		...(s.address ? { address: s.address } : {}),
		...(sameAs.length ? { sameAs } : {})
	};
}
