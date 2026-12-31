import { brand } from '@sa-ecommerce/ui/brand.svelte.js';

/** "Toko Budi Admin", for page titles and the mobile header. */
export function adminName(): string {
	return brand.name ? `${brand.name} Admin` : 'Admin';
}
