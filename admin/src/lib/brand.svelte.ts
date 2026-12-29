/** The store's name and icon in the dashboard's own chrome; '' until loaded. */
export const brand = $state({ name: '', icon: '' });

export function setBrand(s: { name: string; icon_url: string }) {
	brand.name = s.name;
	brand.icon = s.icon_url;
}

/** "Toko Budi Admin", for page titles and the mobile header. */
export function adminName(): string {
	return brand.name ? `${brand.name} Admin` : 'Admin';
}
