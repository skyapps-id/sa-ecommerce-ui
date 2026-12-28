import type { components } from './schema';

type Schemas = components['schemas'];

/**
 * Swagger 2 cannot mark response fields required or nullable, so the generated
 * type is all-optional. The server always sends every field; parent_id is null
 * for a top-level category.
 */
export type Category = Omit<Required<Schemas['CategoryResponse']>, 'parent_id'> & {
	parent_id: string | null;
};
export type CategoryInput = Schemas['CategoryRequest'];
export type Pagination = Required<Schemas['HasMorePaginationMeta']>;

export interface ListResult<T> {
	list: T[];
	pagination: Pagination;
}

export interface CategoryListQuery {
	search?: string;
	parent_id?: string;
	top_level?: boolean;
	is_active?: boolean;
	page?: number;
	limit?: number;
}
