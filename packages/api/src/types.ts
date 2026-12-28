import type { components } from './schema';

type Schemas = components['schemas'];

/**
 * Swagger 2 cannot mark response fields required or nullable, so generated
 * types are all-optional. The server always sends every field; Strict makes
 * them required and lets the listed keys be null.
 */
type Strict<T, Nullable extends keyof T = never> = Omit<Required<T>, Nullable> & {
	[K in Nullable]-?: Exclude<T[K], undefined> | null;
};

export type Pagination = Strict<Schemas['HasMorePaginationMeta']>;

export interface ListResult<T> {
	list: T[];
	pagination: Pagination;
}

// Categories

export type Category = Strict<Schemas['CategoryResponse'], 'parent_id'>;
export type CategoryInput = Schemas['CategoryRequest'];
export type CategoryRef = Strict<Schemas['CategoryRefResponse']>;

export interface CategoryListQuery {
	search?: string;
	parent_id?: string;
	top_level?: boolean;
	is_active?: boolean;
	page?: number;
	limit?: number;
}

// Products: prices are Money, decimal strings of whole rupiah (see money.ts).

export type ProductStatus = 'draft' | 'active' | 'archived';
export type ProductSort = 'newest' | 'price_asc' | 'price_desc';
export type ProductImage = Strict<Schemas['ProductImageResponse']>;

export type ProductVariant = Omit<
	Strict<Schemas['ProductVariantResponse'], 'compare_at_price'>,
	'options'
> & { options: Record<string, string> };

export type Product = Omit<
	Strict<Schemas['ProductResponse']>,
	'category' | 'status' | 'variants' | 'images'
> & {
	category: CategoryRef;
	status: ProductStatus;
	variants: ProductVariant[];
	images: ProductImage[];
};

export type ProductSummary = Omit<
	Strict<Schemas['ProductSummaryResponse'], 'compare_at_price' | 'image_url'>,
	'category' | 'status'
> & { category: CategoryRef; status: ProductStatus };

export type ProductInput = Omit<Schemas['ProductRequest'], 'status' | 'variants' | 'images'> & {
	status?: ProductStatus;
	variants: ProductVariantInput[];
	images?: Schemas['ProductImageRequest'][];
};
export type ProductVariantInput = Omit<Schemas['ProductVariantRequest'], 'compare_at_price'> & {
	compare_at_price?: string | null;
};
export type StockAdjustmentInput = Schemas['StockAdjustmentRequest'];

export interface ProductListQuery {
	search?: string;
	category_id?: string;
	status?: ProductStatus;
	sort?: ProductSort;
	page?: number;
	limit?: number;
}

// Storefront products: no stock counts, only in_stock / low_stock.

export type PublicProductVariant = Omit<
	Strict<Schemas['PublicProductVariantResponse'], 'compare_at_price'>,
	'options'
> & { options: Record<string, string> };

export type PublicProduct = Omit<
	Strict<Schemas['PublicProductResponse']>,
	'category' | 'variants' | 'images'
> & { category: CategoryRef; variants: PublicProductVariant[]; images: ProductImage[] };

export type PublicProductSummary = Omit<
	Strict<Schemas['PublicProductSummaryResponse'], 'compare_at_price' | 'image_url'>,
	'category'
> & { category: CategoryRef };

export interface PublicProductListQuery {
	/** Category slug, including its sub-categories. */
	category?: string;
	q?: string;
	sort?: ProductSort;
	page?: number;
	limit?: number;
}
