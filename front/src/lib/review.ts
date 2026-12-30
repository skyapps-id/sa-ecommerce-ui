/** Reviews on one page of the product page's list. */
export const REVIEWS_PER_PAGE = 5;

/** 4.8 as "4,8" in Indonesian and "4.8" in English, always with its decimal. */
export function ratingText(average: number, locale: 'id' | 'en'): string {
	return average.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US', {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	});
}
