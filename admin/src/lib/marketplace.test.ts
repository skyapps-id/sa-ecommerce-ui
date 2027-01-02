import { describe, expect, it } from 'vitest';
import { id } from './i18n/id';
import {
	bufferInput,
	changesApp,
	eventText,
	isLocal,
	needsOf,
	sellerCenter,
	walletDifference,
	walletWhy
} from './marketplace';

const calm = {
	hold: '' as const,
	cancel_requested: false,
	return_requested: false,
	goods_open: false
};

describe('needsOf', () => {
	it.each([
		[calm, []],
		[{ ...calm, hold: 'external' as const }, []],
		[{ ...calm, hold: 'stock' as const, cancel_requested: true }, ['stock', 'cancel']],
		[{ ...calm, return_requested: true, goods_open: true }, ['return', 'goods']]
	])('%j needs %j', (order, want) => {
		expect(needsOf(order)).toEqual(want);
	});
});

describe('eventText', () => {
	const rupiah = (v: string) => `Rp${v}`;
	it.each([
		['received', 'to_ship', 'Pesanan masuk', 'Perlu dikirim'],
		['status', 'shipped', 'Dikirim', ''],
		['status', 'cancelled: stok habis', 'Dibatalkan', 'stok habis'],
		['status', 'brand_new', 'brand_new', ''],
		['hold', 'unmapped: Kaos: Merah', 'Produk belum dipasangkan', 'Kaos: Merah'],
		['hold', 'external: ', 'Dikirim dari gudang Shopee', ''],
		['settled', '23220', 'Uang cair', 'Rp23220'],
		['goods_returned', 'sobek: lengan', 'Barang dicatat kembali', 'sobek: lengan'],
		['something_new', 'x', 'something_new', 'x']
	])('%s "%s" reads %s "%s"', (event, note, title, text) => {
		expect(eventText({ event, note }, id, rupiah)).toEqual({ title, note: text });
	});
});

it('knows when saving the keys disconnects the shops', () => {
	const old = { mode: 'sandbox' as const, partner_id: '1' };
	expect(changesApp(old, { mode: 'sandbox', partner_id: '1' })).toBe(false);
	expect(changesApp(old, { mode: 'sandbox', partner_id: '2' })).toBe(true);
	expect(changesApp(old, { mode: 'production', partner_id: '1' })).toBe(true);
	expect(changesApp({ ...old, partner_id: '' }, { mode: 'sandbox', partner_id: '2' })).toBe(false);
});

it('takes whole spare stock only', () => {
	expect(['', '5', '1000', '1001', '-1', '2,5', 'x'].map(bufferInput)).toEqual([
		0,
		5,
		1000,
		null,
		null,
		null,
		null
	]);
});

it('opens the side of Shopee the shop is on', () => {
	expect(sellerCenter('simulator', 'http://localhost:8080/')).toBe(
		'http://localhost:8080/v1/sandbox/shopee'
	);
	expect(sellerCenter('production', 'x')).toContain('seller.shopee.co.id');
});

it('knows addresses only this computer opens', () => {
	expect(isLocal('http://localhost:8080/v1')).toBe(true);
	expect(isLocal('https://api.toko.id/v1')).toBe(false);
});

it('compares the balance at Shopee with the books', () => {
	expect(walletDifference({ balance: '100', theirs: null })).toBeNull();
	expect(walletDifference({ balance: '100', theirs: '100' })).toBe(0);
	expect(walletDifference({ balance: '100', theirs: '-20' })).toBe(-120);
});

it('says why a change of the balance waits', () => {
	const why = (kind: 'ads' | 'withdrawal' | 'other', problem = '', voided = false) =>
		walletWhy({ kind, problem, voided }, id, (code) => `<${code}>`);
	const w = id.marketplace.wallet;
	expect(why('withdrawal')).toBe(w.why.withdrawal);
	expect(why('other')).toBe(w.why.other);
	expect(why('ads')).toBe(w.why.pending);
	expect(why('withdrawal', '', true)).toBe(w.why.voided);
	expect(why('ads', 'PERIOD_CLOSED')).toBe(w.problem('<PERIOD_CLOSED>'));
});
