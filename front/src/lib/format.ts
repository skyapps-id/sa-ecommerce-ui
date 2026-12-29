// Money helpers live in the shared API package so both apps stay exact.
export { discountPercent, formatRupiah } from '@sa-ecommerce/api';

const dateTime = {
	id: new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	}),
	en: new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	})
};

/** "28 Des 2026, 20.15 WIB": the store's time, wherever the shopper is. */
export function formatDateTime(iso: string, locale: 'id' | 'en'): string {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return '';
	return `${dateTime[locale].format(d)} WIB`;
}

const shortDateTime = {
	id: new Intl.DateTimeFormat('id-ID', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	}),
	en: new Intl.DateTimeFormat('en-GB', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	})
};

/** "28-12-2026 20.15": compact, for order steps and history (store time). */
export function formatShortDateTime(iso: string, locale: 'id' | 'en'): string {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return '';
	const p = Object.fromEntries(
		shortDateTime[locale].formatToParts(d).map((x) => [x.type, x.value])
	);
	return `${p.day}-${p.month}-${p.year} ${p.hour}${locale === 'id' ? '.' : ':'}${p.minute}`;
}

const dateOnly = {
	id: new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'Asia/Jakarta'
	}),
	en: new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'Asia/Jakarta'
	})
};

/** "28 Des 2026", on the store's calendar. */
export function formatDate(iso: string, locale: 'id' | 'en'): string {
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? '' : dateOnly[locale].format(d);
}
