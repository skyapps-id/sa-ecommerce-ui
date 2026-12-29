import type { StockItem } from '@sa-ecommerce/api';
import type { StockTarget } from './products';

/** +5, −3 (a real minus sign) or 0. */
export function signed(n: number): string {
	return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
}

/** "Kemeja Flanel · M" or just the product name for a single variant. */
export function stockName(productName: string, variantLabel: string): string {
	return variantLabel ? `${productName} · ${variantLabel}` : productName;
}

export function stockTargetOf(s: StockItem): StockTarget {
	return {
		id: s.variant_id,
		label: stockName(s.product_name, s.variant_label),
		stockOnHand: s.stock_on_hand,
		stockReserved: s.stock_reserved
	};
}

/** Where a stock level sits: none left, low (1..lowAt), or fine. */
export function stockLevel(available: number, lowAt: number): 'out' | 'low' | 'ok' {
	if (available <= 0) return 'out';
	return available <= lowAt ? 'low' : 'ok';
}

export const nativeSelect =
	'h-10 rounded-md border border-input bg-transparent pr-8 pl-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30';
