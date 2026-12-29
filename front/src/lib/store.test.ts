import { describe, expect, it } from 'vitest';
import { fallbackStore } from './config';
import { homeTitle, organizationLd, socialLinks, whatsappUrl } from './store';

const store = { ...fallbackStore('id'), name: 'Toko Budi', tagline: 'Murah' };

describe('store', () => {
	it('links WhatsApp with the country code', () => {
		expect(whatsappUrl('08123456789')).toBe('https://wa.me/628123456789');
		expect(whatsappUrl('+628123456789')).toBe('https://wa.me/628123456789');
	});

	it('titles the home page from SEO, then the tagline, then the name', () => {
		expect(homeTitle({ ...store, seo: { ...store.seo, title: 'Judul' } })).toBe('Judul');
		expect(homeTitle(store)).toBe('Toko Budi — Murah');
		expect(homeTitle({ ...store, tagline: '' })).toBe('Toko Budi');
	});

	it('leaves empty fields out of links and structured data', () => {
		expect(socialLinks(store)).toEqual([]);
		const ld = organizationLd({ ...store, instagram: 'https://x', whatsapp: '0812' }, 'https://s');
		expect(ld).toMatchObject({ telephone: '0812', sameAs: ['https://x'] });
		expect(ld).not.toHaveProperty('email');
		expect(ld).not.toHaveProperty('logo');
	});
});
