/**
 * The shop's colours from the one colour the seller picks (server RFC 0013).
 * Every text pair keeps WCAG AA (4.5:1), whatever the pick.
 */

/** The built-in colour; its palette is hand-tuned and equals layout.css. */
export const DEFAULT_THEME_COLOR = '#4338ca';

export interface Theme {
	/** Buttons and other fills. */
	primary: string;
	primaryHover: string;
	/** Text on `primary`. */
	primaryForeground: string;
	/** Links, selected borders, focus ring: readable on white and on `tint`; carries white text. */
	primaryStrong: string;
	/** Dark end of gradients; carries white text. */
	primaryDeep: string;
	/** Light background, and the text on it. */
	tint: string;
	tintForeground: string;
}

const DEFAULT_THEME: Theme = {
	primary: '#4338ca',
	primaryHover: '#3730a3',
	primaryForeground: '#ffffff',
	primaryStrong: '#4338ca',
	primaryDeep: '#1e1b4b',
	tint: '#eef2ff',
	tintForeground: '#312e81'
};

const WHITE = '#ffffff';
const INK = '#0f172a';
const AA = 4.5;

type Rgb = [number, number, number];
/** OKLCH: lightness 0–1, chroma, hue in radians. */
type Lch = [number, number, number];

/** "#4338CA" or "4338ca" as "#4338ca"; null for anything else. */
export function parseColor(s: string | null | undefined): string | null {
	const m = /^#?([0-9a-f]{6})$/i.exec((s ?? '').trim());
	return m ? `#${m[1].toLowerCase()}` : null;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

const linearRgb = (hex: string): Rgb =>
	[1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255)) as Rgb;

function luminance(hex: string): number {
	const [r, g, b] = linearRgb(hex);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two #rrggbb colours, 1–21. */
export function contrast(a: string, b: string): number {
	const [x, y] = [luminance(a), luminance(b)];
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function toLch(hex: string): Lch {
	const [r, g, b] = linearRgb(hex);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		Math.hypot(A, B),
		Math.atan2(B, A)
	];
}

function toRgb([L, C, h]: Lch): Rgb {
	const [a, b] = [C * Math.cos(h), C * Math.sin(h)];
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
}

/** As #rrggbb; chroma a screen cannot show is lowered, so the hue stays. */
function toHex([L, C, h]: Lch): string {
	let c = C;
	let rgb = toRgb([L, c, h]);
	while (c > 0.001 && rgb.some((v) => v < -0.0005 || v > 1.0005)) {
		c *= 0.97;
		rgb = toRgb([L, c, h]);
	}
	const part = (v: number) =>
		Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255)
			.toString(16)
			.padStart(2, '0');
	return `#${rgb.map(part).join('')}`;
}

/** The colour itself, or the lightest darker one that passes. */
function darkenUntil(hex: string, passes: (hex: string) => boolean): string {
	const [L, C, h] = toLch(hex);
	let out = hex;
	for (let l = L; !passes(out) && l > 0; l -= 0.005) out = toHex([l, C, h]);
	return out;
}

const takesWhiteText = (hex: string) => contrast(hex, WHITE) >= 3;

/** `share` (0–1) of colour `a` over colour `b`. */
function mix(a: string, b: string, share: number): string {
	const part = (i: number) =>
		Math.round(
			parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)
		)
			.toString(16)
			.padStart(2, '0');
	return `#${part(1)}${part(3)}${part(5)}`;
}

/** The palette for a picked colour; empty or unreadable gives the built-in one. */
export function deriveTheme(color: string | null | undefined): Theme {
	const picked = parseColor(color);
	if (!picked || picked === DEFAULT_THEME_COLOR) return DEFAULT_THEME;

	// White text when a small nudge makes it readable; bright colours such as
	// yellow keep their look and carry dark text instead.
	const white = takesWhiteText(picked);
	const primary = darkenUntil(picked, (c) => contrast(c, WHITE) >= (white ? AA : 1.5));
	const [L, C, h] = toLch(primary);
	const tint = toHex([0.965, Math.min(C * 0.12, 0.022), h]);
	// The `bg-primary/10` badges.
	const badge = mix(primary, WHITE, 0.1);

	return {
		primary,
		// Away from the text colour, so hovering never makes it harder to read. A
		// near-black colour has no darker shade to show, so it gets lighter.
		primaryHover: toHex([white ? (L > 0.3 ? L - 0.07 : L + 0.1) : L + 0.04, C, h]),
		primaryForeground: white ? WHITE : INK,
		primaryStrong: darkenUntil(primary, (c) => contrast(c, tint) >= AA && contrast(c, badge) >= AA),
		primaryDeep: toHex([Math.min(L, 0.26), Math.min(C * 0.5, 0.09), h]),
		tint,
		tintForeground: toHex([Math.min(L, 0.36), Math.min(C * 0.65, 0.14), h])
	};
}

/** Colours of a coloured header or footer. */
export interface Surface {
	background: string;
	foreground: string;
	/** Secondary text, still readable. */
	muted: string;
	border: string;
	/** Behind a hovered button. */
	hover: string;
}

/**
 * The header's or footer's colours: "brand" is the shop's main colour, "deep"
 * its dark shade, or any #rrggbb. Null keeps the light one.
 */
export function deriveSurface(value: string | null | undefined, theme: Theme): Surface | null {
	let background: string;
	let foreground = WHITE;
	if (value === 'brand') [background, foreground] = [theme.primary, theme.primaryForeground];
	else if (value === 'deep') background = theme.primaryDeep;
	else {
		const picked = parseColor(value);
		if (!picked) return null;
		if (takesWhiteText(picked)) {
			background = darkenUntil(picked, (c) => contrast(c, WHITE) >= AA);
		} else [background, foreground] = [picked, INK];
	}
	// As soft as the background allows.
	let share = 0.75;
	while (share < 1 && contrast(mix(foreground, background, share), background) < AA) share += 0.05;
	return {
		background,
		foreground,
		muted: mix(foreground, background, Math.min(share, 1)),
		border: mix(foreground, background, 0.2),
		// Away from the text colour, like primaryHover.
		hover: foreground === WHITE ? mix('#000000', background, 0.18) : mix(WHITE, background, 0.35)
	};
}
