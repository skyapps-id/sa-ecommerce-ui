import type { Component } from 'svelte';
import type { Messages } from './i18n/index';
import { homeLink, navGroups, reportsLink, settingsLink } from './nav';
import { reportGroups } from './report-menu';
import { settingsGroups } from './settings';

export interface MenuEntry {
	href: string;
	label: string;
	/** Where it is in the menu; empty for the pages above and below the groups. */
	group: string;
	icon: Component;
	description?: string;
}

/** Other words people type for a page, in both languages; never shown. */
const WORDS: Record<string, string> = {
	'/': 'beranda home ringkasan',
	'/categories': 'kelompok jenis',
	'/products': 'barang item sku harga varian goods price',
	'/branches': 'outlet toko store',
	'/warehouses': 'gudang lokasi',
	'/units': 'uom pcs dus',
	'/customers': 'customer pembeli member buyer',
	'/suppliers': 'pemasok vendor',
	'/drivers': 'driver sopir supir',
	'/expense-categories': 'pengeluaran cost',
	'/orders': 'order penjualan online invoice resi',
	'/refunds': 'pengembalian uang kembali money back',
	'/delivery-trips': 'kirim kurir driver rute delivery',
	'/store-sales': 'so penjualan offline kasir toko grosir nota store sales cashier',
	'/receivables':
		'bon kredit hutang pelanggan pelunasan pembayaran tagihan pp debt payments credit',
	'/marketplace/orders':
		'order penjualan produk products mapping pasangkan sku link barang marketplace olshop online',
	'/marketplace/wallet': 'mutasi iklan ads afiliasi penarikan tarik dana uang marketplace olshop',
	'/purchases': 'beli po faktur buy',
	'/purchase-returns': 'retur beli',
	'/payables': 'utang bayar pembayaran pelunasan tempo bh debt supplier payments',
	'/stocks': 'persediaan barang inventory',
	'/stock-movements': 'kartu stok riwayat history',
	'/stock-adjustments': 'koreksi rusak hilang',
	'/stock-opnames': 'hitung fisik count',
	'/stock-transfers': 'pindah gudang move',
	'/cash-accounts': 'rekening saldo bca qris',
	'/cash-transactions': 'biaya pengeluaran pemasukan expense income',
	'/payouts': 'cair dana settlement gateway',
	'/bank-reconciliations': 'mutasi rekening cocokkan',
	'/accounts': 'coa akun perkiraan',
	'/income-statement': 'rugi laba profit loss',
	'/balance-sheet': 'aset modal',
	'/period-closing': 'closing tutup bulan tahun',
	'/banners': 'slide gambar',
	'/promotions': 'voucher diskon kupon discount',
	'/flash-sales': 'diskon kilat',
	'/reviews': 'rating bintang',
	'/users': 'admin karyawan staf staff',
	'/roles': 'hak akses izin permission jabatan',
	'/audit-logs': 'riwayat aktivitas history',
	'/settings/general': 'logo nama alamat kontak',
	'/settings/storefront': 'katalog catalog olshop online shopee marketplace matikan pesanan order',
	'/settings/shipping': 'ongkir kurir courier',
	'/settings/payments': 'gateway midtrans doku xendit cod',
	'/settings/shopee': 'marketplace olshop hubungkan connect api partner kunci',
	'/settings/email': 'smtp surat',
	'/settings/loyalty': 'poin points tier member',
	'/settings/numbering': 'nomor dokumen prefix',
	'/settings/data': 'backup cadangan restore'
};

/** Every page the search can find, in the order of the menu. */
export function menuEntries(m: Messages): MenuEntry[] {
	const top = [homeLink, reportsLink, settingsLink].map((l) => ({
		href: l.href,
		label: m.nav[l.label],
		group: '',
		icon: l.icon
	}));
	return [
		top[0],
		...navGroups.flatMap((g) =>
			g.items
				.filter((i) => !i.soon)
				.map((i) => ({
					href: i.href,
					label: m.nav[i.label],
					group: m.nav[g.label],
					icon: i.icon
				}))
		),
		top[1],
		...reportGroups(m).flatMap((g) =>
			g.pages.map((p) => ({ ...p, group: `${m.nav.reports} · ${m.reports.groups[g.key]}` }))
		),
		top[2],
		...settingsGroups(m).flatMap((g) => g.pages.map((p) => ({ ...p, group: m.nav.settings })))
	];
}

const starts = (text: string, term: string) =>
	text
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.some((w) => w.startsWith(term));

/** How far from the page's name a term was found; undefined when it is nowhere. */
function distance(e: MenuEntry, term: string): number | undefined {
	if (starts(e.label, term) || starts(WORDS[e.href] ?? '', term)) return 0;
	if (e.label.toLowerCase().includes(term)) return 1;
	if (starts(e.group, term)) return 2;
	if (starts(e.description ?? '', term)) return 3;
	return undefined;
}

/** The entries that have every word of the query, the closest first, then in menu order. */
export function searchMenu<T extends MenuEntry>(entries: T[], query: string, limit = 12): T[] {
	const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (!terms.length) return [];
	return entries
		.flatMap((entry) => {
			const found = terms.map((term) => distance(entry, term));
			if (found.includes(undefined)) return [];
			// Between equals: a page before a report on it, then a name that starts this way.
			const report = entry.href.startsWith('/reports/') ? 0.5 : 0;
			const exact = entry.label.toLowerCase().startsWith(terms.join(' ')) ? 0 : 0.25;
			return [{ entry, score: found.reduce<number>((sum, d) => sum + (d ?? 0), report + exact) }];
		})
		.sort((a, b) => a.score - b.score)
		.slice(0, limit)
		.map((r) => r.entry);
}
