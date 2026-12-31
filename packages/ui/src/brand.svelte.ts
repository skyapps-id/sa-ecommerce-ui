/** The store's name and icon in the app's own chrome; '' until loaded. */
export const brand = $state({ name: '', icon: '' });

export function setBrand(s: { name: string; icon_url: string }) {
	brand.name = s.name;
	brand.icon = s.icon_url;
}
