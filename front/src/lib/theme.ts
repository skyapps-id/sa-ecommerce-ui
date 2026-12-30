import type { Surface, Theme } from '@sa-ecommerce/api';

/**
 * The picked colours as CSS variables; `:root:root` outranks layout.css.
 * Promo tickets wear the header's colour, the shop's most visible one.
 */
export function themeCss(t: Theme, header: Surface | null = null): string {
	const vars = {
		primary: t.primary,
		'primary-hover': t.primaryHover,
		'primary-foreground': t.primaryForeground,
		'primary-strong': t.primaryStrong,
		'primary-deep': t.primaryDeep,
		secondary: t.tint,
		'secondary-foreground': t.tintForeground,
		accent: t.tint,
		'accent-foreground': t.tintForeground,
		ring: t.primaryStrong,
		ticket: header?.background ?? t.primary,
		'ticket-foreground': header?.foreground ?? t.primaryForeground
	};
	const body = Object.entries(vars).map(([k, v]) => `--${k}:${v}`);
	return `:root:root{${body.join(';')}}`;
}

/**
 * A coloured header or footer: the same tokens with other values on that
 * element, so everything inside follows. Undefined keeps the light one.
 */
export function surfaceStyle(s: Surface | null): string | undefined {
	if (!s) return undefined;
	const vars = {
		background: s.background,
		foreground: s.foreground,
		'muted-foreground': s.muted,
		border: s.border,
		muted: s.hover,
		accent: s.hover,
		'accent-foreground': s.foreground,
		'primary-strong': s.foreground,
		ring: s.foreground,
		// The cart badge: orange would drown on some colours.
		promo: s.foreground,
		'promo-foreground': s.background
	};
	return Object.entries(vars)
		.map(([k, v]) => `--${k}:${v}`)
		.join(';');
}

/** Browser tab icon of a store without its own: its first letter on its colour. */
export function letterIcon(name: string, t: Theme): string {
	const letter = /[\p{L}\p{N}]/u.exec(name)?.[0].toUpperCase() ?? '';
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${t.primary}"/><text x="32" y="46" font-family="system-ui,sans-serif" font-size="40" font-weight="700" text-anchor="middle" fill="${t.primaryForeground}">${letter}</text></svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
