import { describe, expect, it } from 'vitest';
import { en } from './i18n/en';
import { searchPreview, seoForm, storeError } from './store';

const profile = { name: 'Toko Budi', tagline: 'Murah', description: 'Lengkap' };

describe('searchPreview', () => {
	it('uses the SEO texts, then what the store falls back to', () => {
		expect(searchPreview({ title: 'Judul', description: 'Isi' }, profile)).toEqual({
			title: 'Judul',
			description: 'Isi'
		});
		expect(searchPreview({ title: ' ', description: '' }, profile)).toEqual({
			title: 'Toko Budi — Murah',
			description: 'Lengkap'
		});
	});

	it('cuts long texts', () => {
		const out = searchPreview({ title: 'a'.repeat(80), description: 'b'.repeat(300) }, profile);
		expect(out.title).toHaveLength(60);
		expect(out.description).toHaveLength(160);
	});
});

it('explains refused fields', () => {
	const m = en.storeSettings.errors;
	expect(storeError('instagram', 'must be a username', m)).toBe(m.social);
	expect(storeError('translations.en.hours', 'at most 100 characters', m)).toBe(m.tooLong);
});

it('always has English texts to bind to', () => {
	const s = {
		title: '',
		description: '',
		image_url: '',
		google_verification: '',
		hidden: false,
		translations: {}
	};
	expect(seoForm(s).translations.en).toEqual({ title: '', description: '' });
});
