import type { ShopCode } from './types';

/** The online shops a product can link to, in the order shown. */
export const SHOPS: { code: ShopCode; name: string; example: string }[] = [
	{ code: 'shopee', name: 'Shopee', example: 'https://shopee.co.id/…' }
];

export function shopName(code: ShopCode): string {
	return SHOPS.find((s) => s.code === code)?.name ?? code;
}
