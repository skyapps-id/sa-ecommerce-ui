import nunito from '@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2?url';
import nunitoExt from '@fontsource-variable/nunito-sans/files/nunito-sans-latin-ext-wght-normal.woff2?url';
import rubik from '@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2?url';
import rubikExt from '@fontsource-variable/rubik/files/rubik-latin-ext-wght-normal.woff2?url';

/**
 * The front's fonts, declared in <head> and not in layout.css: the page's
 * script writes that stylesheet anew (in dev), which drops its fonts for a
 * moment and makes all text flicker on every refresh.
 *
 * `optional` with a preload: text never changes font while someone reads. On
 * a connection too slow for the first visit, that page keeps the system font.
 */
interface Face {
	family: string;
	weight: string;
	url: string;
	range: string;
}

// Both sets have the space: the last one declared serves it, so latin comes last.
const FACES: Face[] = [
	{
		family: 'Nunito Sans Variable',
		weight: '200 1000',
		url: nunitoExt,
		range:
			'U+0, U+D, U+20, U+A0, U+100-130, U+132-151, U+154-17E, U+181, U+18A, U+18F, U+192, U+1A0-1A1, U+1AF-1B0, U+1B3-1B4, U+1C4-1CE, U+1D4, U+1E5-1E7, U+1E9-1EB, U+1EF, U+1FA-21B, U+21F, U+226-228, U+22A-22D, U+230-233, U+237, U+253, U+257, U+259, U+292, U+2B9-2BA, U+2BC, U+2BE-2BF, U+2C7-2CC, U+2DD, U+300-301, U+303-304, U+308-309, U+323, U+1E08-1E09, U+1E0C-1E0F, U+1E14-1E17, U+1E1C-1E1D, U+1E20-1E21, U+1E24-1E25, U+1E2A-1E2B, U+1E2E-1E2F, U+1E36-1E37, U+1E3A-1E3B, U+1E42-1E49, U+1E4C-1E53, U+1E5A-1E5B, U+1E5E-1E69, U+1E6C-1E6F, U+1E78-1E7B, U+1E80-1E85, U+1E8E-1E8F, U+1E92-1E93, U+1E97, U+1E9E, U+1EF2-1EF9, U+2020, U+20A1, U+20A3-20A4, U+20A6-20A7, U+20A9, U+20AB, U+20AD-20AE, U+20B1-20B2, U+20B4-20B5, U+20B8-20BA, U+20BC-20BD, U+2113'
	},
	{
		family: 'Nunito Sans Variable',
		weight: '200 1000',
		url: nunito,
		range:
			'U+0, U+D, U+20-7E, U+A0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+300-301, U+303-304, U+308-309, U+323, U+2009, U+200B, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2212, U+2215'
	},
	{
		family: 'Rubik Variable',
		weight: '300 900',
		url: rubikExt,
		range:
			'U+20, U+A0, U+100-130, U+132-151, U+154-161, U+164-17F, U+192, U+1FC-1FF, U+218-21B, U+237, U+2BC, U+2C7, U+2DD, U+300-301, U+303-304, U+308, U+1E80-1E85, U+1E9E, U+1EF2-1EF3, U+2020, U+20AA, U+20AE, U+20B4, U+20B8-20B9, U+20BD'
	},
	{
		family: 'Rubik Variable',
		weight: '300 900',
		url: rubik,
		range:
			'U+20-7E, U+A0-FF, U+131, U+152-153, U+2BC, U+2C6, U+2DA, U+2DC, U+300-301, U+303-304, U+308, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2039-203A, U+2044, U+20AC, U+2122, U+2212, U+2215'
	}
];

/** What every page needs; the rest loads only when a letter asks for it. */
export const PRELOAD_FONTS = [nunito, rubik];

export const FONT_FACES = FACES.map(
	(f) =>
		`@font-face{font-family:'${f.family}';font-style:normal;font-display:optional;font-weight:${f.weight};src:url('${f.url}') format('woff2');unicode-range:${f.range}}`
).join('');
