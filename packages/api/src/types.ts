import type { Locale, TRANSLATED_LOCALES } from './locale';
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

type TranslatedLocale = (typeof TRANSLATED_LOCALES)[number];
/** Translations by language other than id (server RFC 0005). */
export type Translations<T> = Partial<Record<TranslatedLocale, T>>;
/** The slug in every language, for language links and hreflang. */
export type Slugs = Record<Locale, string>;

export interface ListResult<T> {
	list: T[];
	pagination: Pagination;
}

// Categories

/** A row to fill in for the products of a category. */
export type CategorySpec = {
	name: string;
	is_highlight: boolean;
	translations: Translations<{ name: string }>;
};
export type CategoryTranslation = Strict<Schemas['CategoryTranslationResponse']>;
export type Category = Omit<
	Strict<Schemas['CategoryResponse'], 'parent_id'>,
	'translations' | 'specs'
> & {
	translations: Translations<CategoryTranslation>;
	/** Empty for a category that uses its parent's. */
	specs: CategorySpec[];
};
export type CategoryInput = Omit<Schemas['CategoryRequest'], 'translations' | 'specs'> & {
	translations?: Translations<Schemas['CategoryTranslationRequest']>;
	specs?: CategorySpec[];
};
/** A category in the storefront language. */
export type PublicCategory = Omit<
	Strict<Schemas['PublicCategoryResponse'], 'parent_id'>,
	'slugs'
> & {
	slugs: Slugs;
};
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
export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'discount';
export type ProductImage = Strict<Schemas['ProductImageResponse']>;

export type ProductVariant = Omit<
	Strict<Schemas['ProductVariantResponse'], 'compare_at_price' | 'last_purchase_cost'>,
	'options' | 'units'
> & { options: Record<string, string>; units: VariantUnit[] };

/** A specification in the storefront language, such as RAM: 8 GB. */
export type Spec = Strict<Schemas['SpecResponse']>;
export type ProductSpec = Spec & { translations: Translations<Pick<Spec, 'name' | 'value'>> };
export type ProductTranslation = Strict<Schemas['ProductTranslationResponse']>;
/** Online shops a product can link to (server RFC 0013), in the order shown. */
export type ShopCode = 'shopee';
export type ShopLinks = Partial<Record<ShopCode, string>>;
export interface ShopLink {
	shop: ShopCode;
	url: string;
}
export type Product = Omit<
	Strict<Schemas['ProductResponse'], 'min_stock_qty'>,
	| 'category'
	| 'status'
	| 'variants'
	| 'images'
	| 'specs'
	| 'translations'
	| 'cost_method'
	| 'shop_links'
> & {
	shop_links: ShopLinks;
	cost_method: CostMethod;
	category: CategoryRef;
	status: ProductStatus;
	variants: ProductVariant[];
	images: ProductImage[];
	specs: ProductSpec[];
	translations: Translations<ProductTranslation>;
};

export type ProductSummary = Omit<
	Strict<Schemas['ProductSummaryResponse'], 'compare_at_price' | 'image_url'>,
	'category' | 'status' | 'shops'
> & { category: CategoryRef; status: ProductStatus; shops: ShopCode[] };

export type ProductInput = Omit<
	Schemas['ProductRequest'],
	| 'status'
	| 'variants'
	| 'images'
	| 'specs'
	| 'translations'
	| 'cost_method'
	| 'min_stock_qty'
	| 'shop_links'
> & {
	shop_links?: ShopLinks;
	status?: ProductStatus;
	cost_method?: CostMethod;
	min_stock_qty?: string | null;
	variants: ProductVariantInput[];
	images?: Schemas['ProductImageRequest'][];
	specs?: ProductSpec[];
	translations?: Translations<Schemas['ProductTranslationRequest']>;
};
export type ProductVariantInput = Omit<
	Schemas['ProductVariantRequest'],
	'compare_at_price' | 'initial_cost'
> & {
	compare_at_price?: string | null;
	initial_cost?: string | null;
};
export type VariantUnit = Strict<Schemas['VariantUnitResponse']>;

// Stock (server RFC 0010). Quantities and costs are decimal strings; quantities
// are in the base unit unless a line names its unit.

export type CostMethod = 'average' | 'fifo';
export type MovementType =
	| 'receipt'
	| 'issue'
	| 'adjustment'
	| 'return_in'
	| 'return_out'
	| 'transfer_in'
	| 'transfer_out'
	| 'reversal';
export type StockLevel = 'in' | 'low' | 'out';
export type StockSort = 'name' | 'available' | 'value';
export type StockRow = Omit<
	Strict<Schemas['StockRowResponse'], 'image_url' | 'nearest_expiry' | 'last_purchase_cost'>,
	'product_status' | 'cost_method' | 'branches'
> & {
	product_status: ProductStatus;
	cost_method: CostMethod;
	/** Where the stock is; a branch without any is left out. */
	branches: Strict<Schemas['StockAtBranchResponse']>[];
};
export interface StockList extends ListResult<StockRow> {
	/** All stock in the chosen warehouses, whatever else is filtered. */
	expiry_warning_days: number;
}
export interface StockListQuery {
	search?: string;
	/** One or more; their stock is summed. */
	warehouse_id?: string | string[];
	category_id?: string;
	/** Any of these; none keeps all. */
	level?: StockLevel[];
	expiring?: boolean;
	sort?: StockSort;
	page?: number;
	limit?: number;
}
export type LedgerRow = Omit<
	Strict<Schemas['LedgerRowResponse'], 'reversal_of_id'>,
	'movement_type'
> & { movement_type: MovementType };
export interface LedgerQuery {
	variant_id?: string;
	warehouse_id?: string;
	type?: MovementType;
	search?: string;
	/** Business dates, YYYY-MM-DD. */
	from?: string;
	to?: string;
	page?: number;
	limit?: number;
}
export type BatchRow = Strict<Schemas['BatchRowResponse']>;

// Branches (server RFC 0027)

export type Branch = Strict<Schemas['BranchResponse']>;
export type BranchInput = Required<Schemas['BranchRequest']>;

export type Warehouse = Strict<Schemas['WarehouseResponse']>;
export type WarehouseInput = Schemas['WarehouseRequest'];
export type Unit = Strict<Schemas['UnitResponse']>;
export type UnitInput = Schemas['UnitRequest'];

export type DocStatus = 'draft' | 'posted' | 'cancelled';
export type AdjustmentReason = 'opening' | 'found' | 'loss' | 'damage' | 'scrap' | 'expiry';
export type OpnameScope = 'all' | 'category' | 'items';
export type DocItem = Strict<Schemas['DocItemResponse'], 'expiry_date'>;
type DocHeader = { number: string | null; status: DocStatus; posted_at: string | null };

export type StockLineInput = Omit<Schemas['StockLineRequest'], 'reason' | 'batch_id'> & {
	reason?: AdjustmentReason;
	batch_id?: string | null;
};
export type QuickAdjustInput = Omit<Schemas['QuickAdjustRequest'], 'reason' | 'batch_id'> & {
	reason: AdjustmentReason;
	batch_id?: string | null;
};
export type AdjustmentInput = Omit<Schemas['AdjustmentRequest'], 'lines'> & {
	lines: StockLineInput[];
};
export type OpnameInput = Omit<Schemas['OpnameRequest'], 'scope'> & { scope: OpnameScope };
export type OpnameCountInput = { lines?: StockLineInput[]; remove?: string[] };
export type TransferInput = Omit<Schemas['TransferRequest'], 'lines'> & { lines: StockLineInput[] };

export type AdjustmentLine = Omit<
	Strict<Schemas['AdjustmentLineResponse'], 'batch_id' | 'unit_cost'>,
	'reason' | 'item'
> & { reason: AdjustmentReason; item: DocItem };
export type StockAdjustment = Omit<
	Strict<Schemas['AdjustmentResponse'], 'number' | 'posted_at'>,
	'status' | 'lines'
> &
	DocHeader & { lines: AdjustmentLine[] };
export type OpnameLine = Omit<
	Strict<Schemas['OpnameLineResponse'], 'batch_id' | 'unit_cost'>,
	'item'
> & { item: DocItem };
export type StockOpname = Omit<
	Strict<Schemas['OpnameResponse'], 'number' | 'posted_at' | 'category_id'>,
	'status' | 'scope' | 'lines'
> &
	DocHeader & { scope: OpnameScope; lines: OpnameLine[] };
export type OpnameItem = Strict<Schemas['OpnameItemResponse']>;
export type TransferLine = Omit<
	Strict<Schemas['TransferLineResponse'], 'batch_id' | 'unit_cost'>,
	'item'
> & { item: DocItem };
export type StockTransfer = Omit<
	Strict<Schemas['TransferResponse'], 'number' | 'posted_at'>,
	'status' | 'lines'
> &
	DocHeader & { lines: TransferLine[] };
export type StockDocSummary = Omit<
	Strict<Schemas['StockDocSummaryResponse'], 'number' | 'posted_at'>,
	'status'
> & { number: string | null; status: DocStatus; posted_at: string | null };
export interface StockDocQuery {
	status?: DocStatus[];
	warehouse_id?: string;
	search?: string;
	page?: number;
	limit?: number;
}

// Purchasing & cash accounts (server RFC 0011, RFC 0012 §1). Money is a
// decimal string of whole rupiah; unit prices may carry 2 decimals.

export type CashAccountType = 'cash' | 'bank' | 'ewallet';
export type CashAccount = Omit<Strict<Schemas['CashAccountResponse']>, 'type'> & {
	type: CashAccountType;
};
export type CashAccountInput = Omit<Schemas['CashAccountRequest'], 'type'> & {
	type: CashAccountType;
};
export type CashEntry = Strict<Schemas['CashEntryResponse'], 'reference_id'>;
export interface CashEntryQuery {
	from?: string;
	to?: string;
	page?: number;
	limit?: number;
}
export type TaxSettings = Strict<Schemas['TaxSettingsResponse']>;

// Finance (server RFC 0012 §3–7).

export type ExpenseCategory = Strict<Schemas['ExpenseCategoryResponse']>;
export type ExpenseCategoryInput = Schemas['ExpenseCategoryRequest'];

export type CashTxType =
	| 'expense'
	| 'other_income'
	| 'transfer'
	| 'capital_in'
	| 'owner_draw'
	| 'account_out'
	| 'account_in'
	| 'adjustment';
export type CashTransaction = Omit<
	Strict<
		Schemas['CashTransactionResponse'],
		| 'branch_id'
		| 'to_cash_account_id'
		| 'expense_category_id'
		| 'ledger_account_id'
		| 'counted_balance'
	>,
	'type' | 'status'
> & { type: CashTxType; status: 'posted' | 'voided' };
/** An asset or liability account that account_out and account_in may name. */
export type CashTransactionAccount = Omit<
	Strict<Schemas['CashTransactionAccountResponse']>,
	'type'
> & {
	type: LedgerAccountType;
};
export type CashTransactionInput = Omit<Schemas['CashTransactionRequest'], 'type'> & {
	type: CashTxType;
};
export interface CashTransactionQuery {
	type?: CashTxType;
	status?: CashTransaction['status'][];
	cash_account_id?: string;
	expense_category_id?: string;
	search?: string;
	from?: string;
	to?: string;
	page?: number;
	limit?: number;
}

export type PaymentChannel = Strict<Schemas['PaymentChannelResponse'], 'cash_account_id'>;
export type PaymentChannelInput = Omit<Schemas['PaymentChannelRequest'], 'cash_account_id'> & {
	cash_account_id?: string | null;
};

export type ClearingOutstanding = Strict<Schemas['ClearingOutstandingResponse'], 'cash_account_id'>;
export type ClearingItem = Omit<Strict<Schemas['ClearingItemResponse']>, 'kind'> & {
	kind: 'payment' | 'refund';
};
export interface ClearingPending {
	/** Oldest first. */
	list: ClearingItem[];
	has_more: boolean;
}
export type ClearingSettlement = Omit<
	Strict<Schemas['ClearingSettlementResponse']>,
	'status' | 'lines'
> & {
	status: 'posted' | 'cancelled';
	/** Empty in the list. */
	lines: ClearingItem[];
};
export type ClearingSettlementInput = Schemas['ClearingSettlementRequest'];

export type BankReconciliation = Omit<
	Strict<Schemas['BankReconciliationResponse'], 'opening_date' | 'completed_at'>,
	'status'
> & { status: 'draft' | 'completed' };
export type BankReconciliationInput = Schemas['BankReconciliationRequest'];
export type ReconciliationTickInput = Schemas['ReconciliationTickRequest'];
export type ReconciliationAdjustInput = Omit<Schemas['ReconciliationAdjustRequest'], 'kind'> & {
	kind: 'charge' | 'income';
};

export type Supplier = Strict<Schemas['SupplierResponse']>;
export type SupplierInput = Schemas['SupplierRequest'];
export interface SupplierQuery {
	search?: string;
	active?: boolean;
	page?: number;
	limit?: number;
}

export type DiscountKind = 'amount' | 'percent';
export type TaxMode = 'none' | 'included' | 'excluded';
export type PaymentType = 'cash' | 'credit';
export type PurchaseStatus = 'draft' | 'posted' | 'cancelled' | 'voided';
export type PayStatus = 'unpaid' | 'partial' | 'paid';
export type PaymentMethod = 'cash' | 'transfer' | 'other' | 'return';
export type ReturnSettlement = 'reduce_debt' | 'cash_refund' | 'replacement';

export type PurchaseLineInput = Omit<Schemas['PurchaseLineRequest'], 'discount_kind'> & {
	discount_kind?: DiscountKind;
};
export type PurchaseInput = Omit<
	Schemas['PurchaseRequest'],
	'lines' | 'discount_kind' | 'tax_mode' | 'payment_type'
> & {
	lines: PurchaseLineInput[];
	discount_kind?: DiscountKind;
	tax_mode?: TaxMode;
	payment_type: PaymentType;
};
export type PurchaseLine = Omit<
	Strict<Schemas['PurchaseLineResponse'], 'expiry_date'>,
	'item' | 'discount_kind'
> & { item: DocItem; discount_kind: DiscountKind };
export type PurchasePayment = Omit<Strict<Schemas['PurchasePaymentResponse']>, 'method'> & {
	method: PaymentMethod;
};
export type PriceAlert = Strict<Schemas['PriceAlertResponse'], 'old_cost'>;
export type Purchase = Omit<
	Strict<
		Schemas['PurchaseResponse'],
		| 'number'
		| 'supplier_id'
		| 'tax_invoice_amount'
		| 'cash_account_id'
		| 'due_date'
		| 'posted_at'
		| 'voided_at'
	>,
	| 'status'
	| 'discount_kind'
	| 'tax_mode'
	| 'payment_type'
	| 'pay_status'
	| 'lines'
	| 'payments'
	| 'price_alerts'
> & {
	status: PurchaseStatus;
	discount_kind: DiscountKind;
	tax_mode: TaxMode;
	payment_type: PaymentType;
	pay_status: PayStatus;
	lines: PurchaseLine[];
	payments: PurchasePayment[];
	price_alerts: PriceAlert[];
};
export type PurchaseSummary = Omit<
	Strict<Schemas['PurchaseSummaryResponse'], 'number' | 'due_date'>,
	'status' | 'payment_type' | 'pay_status'
> & { status: PurchaseStatus; payment_type: PaymentType; pay_status: PayStatus };
export interface PurchaseQuery {
	status?: PurchaseStatus[];
	supplier_id?: string;
	pay_status?: PayStatus[];
	open?: boolean;
	search?: string;
	page?: number;
	limit?: number;
}

export type Payable = Strict<Schemas['PayableResponse'], 'next_due'>;
export interface Payables {
	list: Payable[];
	debt: string;
	overdue: string;
	due_soon: string;
}
export type SupplierPaymentInput = Omit<Schemas['SupplierPaymentRequest'], 'method'> & {
	method: Exclude<PaymentMethod, 'return'>;
};
export type SupplierPayment = Omit<
	Strict<Schemas['SupplierPaymentResponse'], 'supplier_id' | 'cash_account_id' | 'voided_at'>,
	'method' | 'status' | 'allocations'
> & {
	method: PaymentMethod;
	status: 'posted' | 'voided';
	allocations: Strict<Schemas['PaymentAllocationResponse']>[];
};
export interface SupplierPaymentQuery {
	status?: SupplierPayment['status'][];
	supplier_id?: string;
	search?: string;
	page?: number;
	limit?: number;
}

export type PurchaseReturnInput = Omit<Schemas['PurchaseReturnRequest'], 'settlement'> & {
	settlement: ReturnSettlement;
};
export type PurchaseReturnLine = Omit<
	Strict<Schemas['PurchaseReturnLineResponse'], 'batch_id' | 'unit_cost_base'>,
	'item'
> & { item: DocItem };
export type PurchaseReturn = Omit<
	Strict<
		Schemas['PurchaseReturnResponse'],
		'number' | 'purchase_id' | 'refund_cash_account_id' | 'supplier_payment_id' | 'posted_at'
	>,
	'status' | 'settlement' | 'lines'
> & { status: DocStatus; settlement: ReturnSettlement; lines: PurchaseReturnLine[] };
export type PurchaseReturnSummary = Omit<
	Strict<Schemas['PurchaseReturnSummaryResponse'], 'number'>,
	'status' | 'settlement'
> & { status: DocStatus; settlement: ReturnSettlement };

export interface ProductListQuery {
	search?: string;
	category_id?: string;
	status?: ProductStatus[];
	sort?: ProductSort;
	page?: number;
	limit?: number;
}

// Storefront products: no stock counts, only in_stock / low_stock.

/** A live flash price (server RFC 0009): price is then the flash price. */
export type PublicFlashOffer = Strict<Schemas['PublicFlashOfferResponse'], 'per_customer_limit'>;

export type PublicProductVariant = Omit<
	Strict<Schemas['PublicProductVariantResponse'], 'compare_at_price'>,
	'options' | 'flash_sale'
> & { options: Record<string, string>; flash_sale: PublicFlashOffer | null };

export type PublicProduct = Omit<
	Strict<Schemas['PublicProductResponse']>,
	'category' | 'variants' | 'images' | 'specs' | 'slugs' | 'rating' | 'shop_links'
> & {
	/** Empty while the store hides them. */
	shop_links: ShopLink[];
	/** Null while the store has reviews switched off. */
	rating: ProductRating | null;
	category: CategoryRef;
	variants: PublicProductVariant[];
	images: ProductImage[];
	specs: Spec[];
	slugs: Slugs;
};

export type PublicProductSummary = Omit<
	Strict<
		Schemas['PublicProductSummaryResponse'],
		'compare_at_price' | 'image_url' | 'flash_ends_at'
	>,
	'category' | 'slugs' | 'rating'
> & {
	category: CategoryRef;
	slugs: Slugs;
	/** Null without reviews, or while they are switched off. */
	rating: Rating | null;
};

export interface PublicProductListQuery {
	locale?: Locale;
	/** Category slug in any language, including its sub-categories. */
	category?: string;
	q?: string;
	/** Only products with a struck-through price. */
	on_sale?: boolean;
	/** Only products in stock in this place, one of the store's places. */
	place?: string;
	sort?: ProductSort;
	page?: number;
	limit?: number;
}

// Auth & account (server RFC 0006)

/** What a built-in role is called in code; '' for a role the shop made. */
export type RoleCode = NonNullable<Schemas['RoleResponse']['code']>;
export type UserRole = Strict<Schemas['UserRoleResponse']>;
/** The signed-in user of the dashboard; without a role they may do nothing. */
export type Admin = Omit<Strict<Schemas['AdminResponse'], 'last_login_at'>, 'role'> & {
	role: UserRole | null;
};
export type User = Omit<Strict<Schemas['UserResponse'], 'last_login_at'>, 'role'> & {
	role: UserRole | null;
};
export type UserInput = Required<Schemas['UserRequest']>;
export type CreateUserInput = Required<Schemas['CreateUserRequest']>;
export type Role = Strict<Schemas['RoleResponse']>;
export type RoleInput = Required<Schemas['RoleRequest']>;
export type Permission = Strict<Schemas['PermissionResponse']>;
/** One field before and after: any JSON value, null when there was none. */
export type AuditChange = { field: string; old: unknown; new: unknown };
export type AuditLog = Omit<Strict<Schemas['AuditLogResponse']>, 'changes'> & {
	changes: AuditChange[];
};
export type Customer = Strict<Schemas['CustomerResponse'], 'phone' | 'avatar_url'>;
/** The token is for the front server's httpOnly cookie, never for the browser. */
export type CustomerSession = Omit<Strict<Schemas['CustomerSessionResponse']>, 'customer'> & {
	customer: Customer;
};
export type LoginInput = Required<Schemas['LoginRequest']>;
export type RegisterInput = Schemas['RegisterRequest'] &
	Required<Pick<Schemas['RegisterRequest'], 'name' | 'email' | 'password'>>;
export type ProfileInput = Schemas['ProfileRequest'] &
	Required<Pick<Schemas['ProfileRequest'], 'name'>>;
export type ChangePasswordInput = Schemas['ChangePasswordRequest'] &
	Required<Pick<Schemas['ChangePasswordRequest'], 'new_password'>>;
export type Address = Strict<Schemas['AddressResponse'], 'latitude' | 'longitude'>;
export type AddressInput = Omit<
	Required<Schemas['AddressRequest']>,
	'note' | 'is_default' | 'postal_code' | 'latitude' | 'longitude'
> & {
	note?: string;
	is_default?: boolean;
	/** Empty: the server uses the village's postal code. */
	postal_code?: string;
	/** Map pin: both or neither. */
	latitude?: number | null;
	longitude?: number | null;
};

/** Province (1), city (2), district (3) or village (4) — server RFC 0007. */
export type Region = Strict<
	Omit<Schemas['RegionResponse'], 'postal_code' | 'latitude' | 'longitude'>
> & {
	/** Villages only. */
	postal_code?: string;
	/** Provinces and cities only: their centre. */
	latitude?: number;
	longitude?: number;
};

// Cart (server RFC 0004 §3)

export type CartProblem =
	| ''
	| 'unavailable'
	| 'out_of_stock'
	| 'insufficient_stock'
	/** More than the flash sale allows: lower it to max_quantity. */
	| 'flash_limit';
export type CartItem = Omit<
	Strict<Schemas['CartItemResponse'], 'compare_at_price' | 'image_url'>,
	'problem' | 'flash_sale'
> & { problem: CartProblem; flash_sale: PublicFlashOffer | null };
/** token is present only when the call created a guest cart. */
export type Cart = Omit<
	Strict<Schemas['CartResponse']>,
	'items' | 'token' | 'promotions' | 'groups'
> & {
	items: CartItem[];
	/** The parcels it becomes, one per branch; empty when the store has one. */
	groups: { branch: OrderBranch; variant_ids: string[] }[];
	/** Null when there is nothing to buy. */
	promotions: CartPromotions | null;
	token?: string;
};
export type CartAddInput = Strict<Schemas['CartAddRequest']>;

// Banners (server RFC 0008)

export type BannerTranslation = Strict<Schemas['BannerTranslationResponse']>;
export type Banner = Omit<
	Strict<Schemas['BannerResponse'], 'mobile_image_url' | 'link_url' | 'starts_at' | 'ends_at'>,
	'translations'
> & { translations: Translations<BannerTranslation> };
export type BannerInput = Omit<
	Schemas['BannerRequest'],
	'translations' | 'mobile_image_url' | 'link_url' | 'starts_at' | 'ends_at'
> & {
	mobile_image_url?: string | null;
	link_url?: string | null;
	/** RFC 3339; null leaves that side of the schedule open. */
	starts_at?: string | null;
	ends_at?: string | null;
	translations?: Translations<Schemas['BannerTranslationRequest']>;
};
/** A live banner in the storefront language. */
export type PublicBanner = Strict<Schemas['PublicBannerResponse'], 'mobile_image_url' | 'link_url'>;

// Checkout & orders (server RFC 0004 §4–5)

export type ShippingOptionKind = 'provider' | 'store' | 'pickup';
export type ShippingOption = Omit<Strict<Schemas['ShippingOptionResponse']>, 'kind' | 'pricing'> & {
	kind: ShippingOptionKind;
	/** What the shopper pays with this delivery, promotions included. */
	pricing: PromotionPricing;
};
export type PickupInfo = Strict<Schemas['PickupResponse']>;
/** Where an order ships from; place is what shoppers call it, a city (server RFC 0027). */
export type OrderBranch = Strict<Schemas['OrderBranchResponse']>;
/** What one branch ships: it becomes one order. */
export type CheckoutGroup = Omit<
	Strict<Schemas['CheckoutGroupResponse']>,
	'branch' | 'lines' | 'options' | 'pickup'
> & {
	branch: OrderBranch;
	lines: { variant_id: string; quantity: number }[];
	options: ShippingOption[];
	/** Null when the branch does not offer it. */
	pickup: PickupInfo | null;
};
/** The delivery chosen for what one branch ships. */
export type ShipmentChoice = Strict<Schemas['ShipmentChoiceRequest']>;
export type CheckoutQuote = Omit<
	Strict<Schemas['CheckoutQuoteResponse']>,
	'groups' | 'pricing' | 'vouchers'
> & {
	/** One per branch that ships; nearly always one. */
	groups: CheckoutGroup[];
	/** Before a delivery is chosen. */
	pricing: PromotionPricing;
	/** What the shopper could pick, the best usable one first. */
	vouchers: VoucherChoice[];
};
/** An address typed at checkout; not saved. */
export type CheckoutAddressInput = Omit<
	Required<Schemas['CheckoutAddressRequest']>,
	'note' | 'postal_code' | 'latitude' | 'longitude'
> & {
	note?: string;
	postal_code?: string;
	latitude?: number | null;
	longitude?: number | null;
};
/** A saved address (signed in), a typed one, or neither for pick-up. */
export interface CheckoutDestination {
	address_id?: string;
	address?: CheckoutAddressInput;
}
export type PlaceOrderInput = CheckoutDestination & {
	contact_name: string;
	email: string;
	phone: string;
	/** One for every group of the quote; BRANCH_CHANGED when those are others now. */
	shipments: ShipmentChoice[];
	/** The total shown to the shopper; PRICE_CHANGED (details.total) when it differs. */
	expected_total: string;
	note?: string;
	/** One of checkout.paymentMethods; without it the order page asks. */
	payment_method?: string;
	voucher_codes?: string[];
};

export type OrderStatus =
	| 'PENDING_PAYMENT'
	| 'PAID'
	/** Paid at the door: goes ahead without a payment. */
	| 'CONFIRMED'
	| 'PROCESSING'
	| 'SHIPPED'
	| 'DELIVERED'
	| 'COMPLETED'
	| 'EXPIRED'
	| 'CANCELLED';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';
export type OrderAddress = Strict<Schemas['OrderAddressResponse'], 'latitude' | 'longitude'>;
export type OrderItem = Omit<Strict<Schemas['OrderItemResponse'], 'image_url'>, 'review'> & {
	/** What the shopper wrote about it; null while reviews are off. */
	review: OrderReview | null;
};
/** An ordered item as it was bought, whatever the product became since. */
export type OrderedItem = Omit<
	Strict<Schemas['OrderedItemResponse'], 'compare_at_price'>,
	'images' | 'options' | 'specs' | 'live'
> & {
	images: ProductImage[];
	specs: Spec[];
	options: { name: string; value: string }[];
	/** The product as sold now; null when it no longer is. */
	live: Strict<Schemas['LiveProductResponse'], 'price'> | null;
};
export type OrderPayment = Omit<
	Strict<Schemas['PaymentResponse'], 'method' | 'redirect_url' | 'paid_at' | 'code' | 'code_kind'>,
	'status' | 'transfer'
> & {
	status: PaymentStatus;
	/** Set when it goes to the store's own bank account (server RFC 0030). */
	transfer: BankTransfer | null;
};
/** rejected: the store did not find the money; the shopper may send proof again. */
export type BankTransfer = Omit<
	Strict<Schemas['BankTransferResponse'], 'submitted_at' | 'received_amount'>,
	'status'
> & { status: 'waiting' | 'submitted' | 'rejected' | 'received' };
export type PaymentMethodOption = Strict<Schemas['PaymentMethodResponse']>;
export interface PaymentOptions {
	/** Empty when the shopper picks one on the gateway's own page. */
	methods: PaymentMethodOption[];
	/** Where test codes are paid; empty in production. */
	simulator_url: string;
}
/** One status change of an order. */
export interface OrderHistoryEntry {
	status: OrderStatus;
	at: string;
}
/** The courier carrying the order; tracking_no may be empty for the store's own courier. */
export type Shipment = Omit<Strict<Schemas['ShipmentResponse']>, 'events'> & {
	/** Steps so far, newest first; empty in lists. Arrival is the order's DELIVERED. */
	events: ShipmentEvent[];
};
/** Where a parcel can be between the store and the door. */
export type ShipmentStep = 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivery_failed';
export type ShipmentEvent = Omit<Strict<Schemas['ShipmentEventResponse']>, 'status'> & {
	status: ShipmentStep;
};
export interface TrackShipmentInput {
	status: ShipmentStep;
	/** Both are shown to the shopper. */
	location?: string;
	note?: string;
}
/** The shopper asked to cancel while the order was being packed; answer is why the store refused. */
export type CancelRequest = Omit<
	Strict<Schemas['CancelRequestResponse'], 'decided_at'>,
	'status'
> & {
	status: 'pending' | 'approved' | 'rejected';
};
/** Another order of the same checkout. */
export type OrderSibling = Omit<Strict<Schemas['OrderSiblingResponse']>, 'status'> & {
	status: OrderStatus;
};
export interface OrderBill {
	/** What one payment pays for all of them; at the door, this order's own total. */
	total: string;
	orders: OrderSibling[];
}
export type Invoice = Strict<Schemas['InvoiceResponse']>;
export type Order = Omit<
	Strict<
		Schemas['OrderResponse'],
		| 'address'
		| 'paid_at'
		| 'processing_at'
		| 'shipped_at'
		| 'delivered_at'
		| 'completed_at'
		| 'cancelled_at'
		| 'payment'
		| 'shipment'
		| 'driver'
	>,
	| 'branch'
	| 'bill'
	| 'status'
	| 'items'
	| 'address'
	| 'payment'
	| 'history'
	| 'pickup'
	| 'shipment'
	| 'driver'
	| 'cancel_request'
	| 'invoice'
	| 'refund'
	| 'promotions'
> & {
	status: OrderStatus;
	/** Null when the store has only one. */
	branch: OrderBranch | null;
	/** The other orders one payment pays for; null when there are none, and in lists. */
	bill: OrderBill | null;
	items: OrderItem[];
	/** Already in discount and shipping_cost; empty in lists. */
	promotions: AppliedPromotion[];
	address: OrderAddress | null;
	/** Issued when the order is paid; null in lists. */
	invoice: Invoice | null;
	payment: OrderPayment | null;
	shipment: Shipment | null;
	/** The store's driver who has it with them now; null in lists. */
	driver: OrderDriver | null;
	cancel_request: CancelRequest | null;
	/** Money that goes, or went, back to the shopper; null in lists. */
	refund: RefundInfo | null;
	/** Every status the order has had, oldest first. */
	history: OrderHistoryEntry[];
	/** Where to collect a pick-up order; only on the order page. */
	pickup?: PickupInfo | null;
};

// Store delivery (server RFC 0023)

export type VehicleKind = 'motorcycle' | 'car' | 'van';
export type Driver = Omit<Strict<Schemas['DriverResponse']>, 'vehicle'> & { vehicle: VehicleKind };
export type DriverCandidate = Strict<Schemas['DriverCandidateResponse']>;
export type NewDriverInput = Strict<Schemas['CreateDriverRequest']>;
export type DriverInput = Strict<Schemas['UpdateDriverRequest']>;
export type TripStatus = 'assigned' | 'on_road' | 'done' | 'cancelled';
export type StopStatus = 'pending' | 'heading' | 'delivered' | 'failed';
export type StopFailReason = 'not_home' | 'wrong_address' | 'refused' | 'unreachable' | 'other';
export type TripItem = Strict<Schemas['TripItemResponse'], 'image_url'>;
export type TripOrder = Omit<
	Strict<Schemas['TripOrderResponse']>,
	'address' | 'items' | 'status'
> & { status: OrderStatus; address: OrderAddress | null; items: TripItem[] };
export type TripStop = Omit<
	Strict<Schemas['TripStopResponse'], 'finished_at'>,
	'status' | 'fail_reason' | 'order'
> & { status: StopStatus; fail_reason: '' | StopFailReason; order: TripOrder };
export type DriverPosition = Strict<Schemas['DriverPositionResponse']>;
/** stops and position are empty in lists. */
export type Trip = Omit<
	Strict<Schemas['TripResponse'], 'started_at' | 'finished_at'>,
	'status' | 'driver' | 'stops' | 'position'
> & { status: TripStatus; driver: Driver; stops: TripStop[]; position: DriverPosition | null };
/** line is [longitude, latitude] of every bend; empty without a way to show. */
export type TripRoute = Omit<
	Strict<Schemas['RouteResponse']>,
	'store' | 'line' | 'passed' | 'legs'
> & {
	/** [longitude, latitude] */
	store: [number, number] | null;
	line: [number, number][];
	/** The way already driven. */
	passed: [number, number][];
	legs: Strict<Schemas['RouteLegResponse']>[];
};
export type DriverDay = Strict<Schemas['DriverDayResponse']>;
export type DriverSummary = Omit<Strict<Schemas['DriverSummaryResponse']>, 'days'> & {
	days: DriverDay[];
};
export interface TripListQuery {
	status?: TripStatus[];
	driver_id?: string;
	cash_held?: boolean;
	/** Trip or order number. */
	q?: string;
	page?: number;
	limit?: number;
}
export interface ReadyOrders {
	list: TripOrder[];
	has_more: boolean;
}
/** order_nos in the order to visit them. */
export type TripInput = Strict<Schemas['TripRequest']>;
/** payment is "cash" when the driver took the money just now. */
export type ArriveInput = Omit<Schemas['ArriveRequest'], 'payment'> & {
	receiver_name: string;
	payment?: 'cash' | '';
};
export type FailStopInput = { reason: StopFailReason; note?: string };
export type PositionInput = Strict<Schemas['PositionRequest']>;
export type TripDepositInput = Strict<Schemas['TripDepositRequest']>;
/** kind link: the QR opens the gateway's payment page. */
export type DoorPayment = Omit<Strict<Schemas['DoorPaymentResponse']>, 'kind'> & {
	kind: 'qris' | 'link';
};
export type OrderDriver = Omit<Strict<Schemas['OrderDriverResponse']>, 'vehicle'> & {
	vehicle: VehicleKind;
};
export interface OrderDriverStatus {
	driver: OrderDriver | null;
	/** Its place in the trip, and the stops still to visit first; null once finished. */
	turn: { number: number; total: number; before: number } | null;
	/** The other stops on the map. */
	stops: { number: number; done: boolean; at: [number, number] }[];
	/** The way already driven, from the store on. */
	passed: [number, number][];
	/** [longitude, latitude] */
	store: [number, number] | null;
	position: DriverPosition | null;
	/** From the driver past the stops before to this address; [longitude, latitude] of every bend. */
	way: { line: [number, number][]; distance: number; duration: number } | null;
}
/** An order's latest place on a trip. */
export type OrderTrip = Omit<Strict<Schemas['OrderTripResponse']>, 'status' | 'stop_status'> & {
	status: TripStatus;
	stop_status: StopStatus;
};

// Refunds (server RFC 0019)

export type Bank = Strict<Schemas['BankResponse']>;
export type BankAccount = Strict<Schemas['BankAccountResponse']>;
export type BankAccountInput = Strict<Schemas['BankAccountRequest']>;
export type SaveBankAccountInput = Strict<Schemas['SaveBankAccountRequest']>;
/** A saved account by its id, or a new one; save keeps the new one with the customer. */
export type RefundAccountInput = Partial<Strict<Schemas['RefundAccountRequest']>>;
export type RefundStatus = 'waiting_account' | 'ready' | 'done';
export type RefundAccount = Strict<Schemas['RefundAccountResponse']>;
export type RefundInfo = Omit<
	Strict<Schemas['OrderRefundInfoResponse'], 'done_on'>,
	'status' | 'account'
> & { status: RefundStatus; account: RefundAccount | null };
export type RefundRow = Omit<
	Strict<Schemas['RefundRowResponse'], 'customer_id'>,
	'status' | 'via' | 'order_status'
> & { status: RefundStatus; order_status: OrderStatus; via: '' | 'account' | 'gateway' };
export interface RefundListQuery {
	status?: RefundStatus[];
	/** Order number, shopper, phone, account number or holder. */
	q?: string;
	page?: number;
	limit?: number;
}
/** One line about an order that was placed or changed. */
export type OrderEvent = Omit<Strict<Schemas['OrderEventResponse'], 'paid_at'>, 'status'> & {
	status: OrderStatus;
};

export type OrderTab = 'to_pay' | 'to_ship' | 'to_receive' | 'completed' | 'cancelled';
/** A page of the shopper's orders, with how many orders sit under every tab. */
export interface OrderList extends ListResult<Order> {
	counts: Record<OrderTab, number>;
}

// Reviews (server RFC 0016)

export type Rating = Strict<Schemas['RatingResponse']>;
/** stars counts reviews from one star to five. */
export type ProductRating = Strict<Schemas['ProductRatingResponse']>;
export type PublicReview = Strict<Schemas['PublicReviewResponse'], 'replied_at'>;
export type OrderReview = Strict<Schemas['OrderReviewResponse']>;
export type ReviewInput = Strict<Schemas['WriteReviewRequest']>;
export type AdminReview = Strict<Schemas['AdminReviewResponse'], 'image_url' | 'replied_at'>;
export type ReviewSettings = Strict<Schemas['ReviewSettingsBody']>;
export type ReviewSort = 'newest' | 'highest' | 'lowest';
export type ReviewStatus = 'visible' | 'hidden';
export interface ReviewListQuery {
	rating?: string[];
	sort?: ReviewSort;
	page?: number;
	limit?: number;
}
export interface AdminReviewListQuery extends ReviewListQuery {
	q?: string;
	status?: ReviewStatus[];
}

// Customers and loyalty (server RFC 0015)

export type LoyaltyTier = Strict<Schemas['LoyaltyTierBody']>;
export type LoyaltySettings = Omit<Strict<Schemas['LoyaltySettingsBody']>, 'tiers'> & {
	tiers: LoyaltyTier[];
};
/** Where a customer stands this year; next_tier is null at the top. */
export type LoyaltyStatus = Omit<
	Strict<Schemas['LoyaltyStatusResponse']>,
	'tier' | 'next_tier' | 'tiers'
> & {
	tier: LoyaltyTier | null;
	next_tier: LoyaltyTier | null;
	/** The whole ladder, lowest first. */
	tiers: LoyaltyTier[];
};
export type AdminCustomerRow = Omit<
	Strict<Schemas['AdminCustomerRow'], 'phone' | 'last_order_at'>,
	'tier'
> & {
	/** Null while loyalty is off. */
	tier: LoyaltyTier | null;
};
export type AdminCustomer = Customer & {
	last_login_at: string | null;
	/** Paid orders that were not cancelled. */
	order_count: number;
	online_spent: string;
	/** Bought in the stores, without returns. */
	store_sales: number;
	store_spent: string;
	/** Online and in the stores. */
	total_spent: string;
	last_order_at: string | null;
	address: string;
	notes: string;
	credit_limit: string | null;
	credit_allowed: boolean;
	owed: string;
	addresses: Address[];
	loyalty: LoyaltyStatus;
};

// Document numbers (server RFC 0010 §10)

export type NumberReset = 'daily' | 'monthly' | 'yearly' | 'never';
/** last_number is null while the current period has no number yet. */
export type NumberFormat = Strict<Schemas['NumberConfigResponse'], 'last_number'>;
export type NumberFormatInput = Strict<Schemas['NumberConfigRequest']>;
/** Online orders: a random part instead of a counter. */
export type OrderNumberFormat = Strict<Schemas['OrderNumberFormat']>;

// Orders (admin)

export type OrderActor = 'system' | 'customer' | 'admin' | 'driver';
export type AdminOrderAction =
	| 'process'
	| 'ship'
	| 'deliver'
	| 'cancel'
	| 'refund_done'
	| 'edit_tracking'
	| 'track'
	| 'approve_cancel'
	| 'reject_cancel'
	| 'book_courier'
	| 'cancel_courier'
	| 'refresh_courier'
	/** Put it on a trip of the store's own drivers. */
	| 'assign_driver'
	/** Answer a bank transfer. */
	| 'receive_transfer'
	| 'reject_transfer';
/** A courier asked to collect the order through the shipping provider (server RFC 0022). */
export type CourierBooking = Strict<Schemas['CourierBookingResponse'], 'pickup_at'>;
/** One history row with who made it and the staff note. */
export interface AdminOrderHistoryEntry {
	from_status: OrderStatus | null;
	to_status: OrderStatus;
	actor: OrderActor;
	actor_id: string | null;
	note: string;
	created_at: string;
}
export type AdminOrder = Order & {
	customer_id: string | null;
	/** Money was received that must go back. */
	needs_refund: boolean;
	admin_history: AdminOrderHistoryEntry[];
	/** What the admin may do now; the server decides. */
	next_actions: AdminOrderAction[];
	/** Null in the list. */
	money: OrderMoney | null;
	/** The latest courier booked through the provider; null in the list. */
	courier: CourierBooking | null;
	/** Its latest place on a driver's trip; null when it never was on one. */
	trip: OrderTrip | null;
	/** Where a test parcel on its way is reported delivered; empty in the list and in production. */
	courier_simulator_url: string;
};
export type OrderRefund = Omit<Strict<Schemas['OrderRefundResponse']>, 'via'> & {
	via: 'account' | 'gateway';
};
/** What the order received and gave back (server RFC 0012 §6). */
export type OrderMoney = Omit<Strict<Schemas['OrderMoneyResponse']>, 'refunds'> & {
	refunds: OrderRefund[];
};
export type RefundDoneInput = Omit<Schemas['RefundDoneRequest'], 'via'> & {
	via: 'account' | 'gateway';
};
export interface AdminOrderListQuery {
	status?: OrderStatus[];
	needs_refund?: boolean;
	/** Only orders whose shopper asked to cancel and waits for an answer. */
	cancel_requested?: boolean;
	/** Only orders whose bank transfer waits to be checked. */
	transfer_review?: boolean;
	customer_id?: string;
	/** Order number, contact name, email, phone or tracking number, or the amount of a transfer. */
	q?: string;
	/** YYYY-MM-DD (WIB), inclusive. */
	from?: string;
	to?: string;
	page?: number;
	limit?: number;
}
export interface AdminOrderList extends ListResult<AdminOrder> {
	/** Every status, whatever the filter. */
	counts: Record<OrderStatus, number>;
	needs_refund: number;
	/** Cancel requests waiting for an answer; 100 means 100 or more. */
	cancel_requests: number;
	/** Bank transfers to check; 100 means 100 or more. */
	transfer_reviews: number;
}
export interface ShipOrderInput {
	/** Required unless the store's own courier delivers. */
	tracking_no?: string;
	note?: string;
}
export interface AdminCancelOrderInput {
	reason: string;
	/** Put a paid order's items back on hand. */
	restock?: boolean;
}

export interface PlacedOrder {
	order: Order;
	/** Opens the order without signing in (X-Order-Token): keep it. */
	access_token: string;
	/** Payment page; empty when the order page has the code to pay with, or has to ask for a method. */
	redirect_url: string;
}

// Shipping settings (admin)

export type Courier = Strict<Schemas['CourierResponse']>;
export type StoreCourierZone = Strict<Schemas['StoreCourierZoneResponse']>;
export type ShippingSettings = Omit<
	Strict<Schemas['ShippingSettingsResponse']>,
	'origin' | 'store_courier' | 'pickup'
> & {
	origin: Strict<Schemas['ShippingOriginResponse'], 'latitude' | 'longitude'>;
	store_courier: Omit<Strict<Schemas['StoreCourierResponse']>, 'zones' | 'cod'> & {
		zones: StoreCourierZone[];
		cod: Strict<Schemas['CODSettingsResponse']>;
	};
	pickup: Strict<Schemas['StorePickupResponse']>;
};
/** Provider couriers offered at checkout, "provider:code"; the same in every branch. */
export interface CourierSettings {
	enabled_couriers: string[];
	couriers: Courier[];
}
export interface ShippingSettingsInput {
	origin: {
		contact_name: string;
		phone: string;
		address_line: string;
		region_code: string;
		postal_code?: string;
		latitude?: number | null;
		longitude?: number | null;
	};
	store_courier: {
		enabled: boolean;
		name: string;
		max_weight_gram: number;
		zones: { region_code: string; price: string; etd: string }[];
		cod: { enabled: boolean; max_total: string; guest_allowed: boolean };
	};
	pickup: { enabled: boolean; name: string; address: string; hours: string; instructions: string };
}

// Payment gateways and carriers (server RFC 0022)

export type ProviderField = Strict<Schemas['ProviderFieldResponse']>;
export type Provider = Omit<Strict<Schemas['ProviderResponse'], 'keys_updated_at'>, 'fields'> & {
	fields: ProviderField[];
};
export interface ProviderList {
	/** False until the server has a SETTINGS_SECRET. */
	can_store_keys: boolean;
	list: Provider[];
}
export interface ProviderInput {
	values: Record<string, string>;
	secrets: Record<string, string>;
}
export type ProviderTest = Strict<Schemas['ProviderTestResponse']>;
export interface PaymentRoutesInput {
	/** The provider whose own page asks how to pay, or empty. */
	hosted: string;
	/** Payment kind to provider; one left out is off. */
	routes: Record<string, string>;
	/** "provider:code". */
	methods: string[];
}
export interface PaymentRoutes extends PaymentRoutesInput {
	available: Strict<Schemas['PaymentMethodChoiceResponse']>[];
}
/** Service group to provider; one left out is off. */
export interface ShippingRoutes {
	routes: Record<string, string>;
}

// Flash sales (server RFC 0009)

export type FlashSaleStatus = 'scheduled' | 'live' | 'ended' | 'inactive';
export type FlashSaleItem = Strict<
	Schemas['FlashSaleItemResponse'],
	'image_url' | 'per_customer_limit'
>;
export type FlashSale = Omit<Strict<Schemas['FlashSaleResponse']>, 'items' | 'status'> & {
	status: FlashSaleStatus;
	items: FlashSaleItem[];
};
export interface FlashSaleList {
	list: FlashSale[];
	server_time: string;
}
export interface FlashSaleInput {
	title: string;
	/** RFC 3339 times. */
	starts_at: string;
	ends_at: string;
	is_active: boolean;
	items: {
		variant_id: string;
		flash_price: string;
		quota: number;
		per_customer_limit: number | null;
	}[];
}
export type FlashVariant = Omit<
	Strict<Schemas['FlashVariantResponse'], 'image_url'>,
	'product_status'
> & {
	product_status: ProductStatus;
};
export type PublicFlashSaleItem = Omit<
	Strict<Schemas['PublicFlashSaleItemResponse'], 'image_url'>,
	'slugs'
> & { slugs: Slugs };
export type PublicFlashSale = Omit<Strict<Schemas['PublicFlashSaleResponse']>, 'items'> & {
	items: PublicFlashSaleItem[];
};

// Promotions & vouchers (server RFC 0018)

export type PromotionKind = 'auto' | 'voucher';
export type PromotionState = 'draft' | 'scheduled' | 'live' | 'paused' | 'ended';
export type PromotionAudience = 'everyone' | 'members' | 'new_customers' | 'tiers' | 'customers';
export type PromotionScope = 'all' | 'categories' | 'products';
export type PromotionReward = 'percentage' | 'fixed_amount' | 'buy_x_get_y' | 'free_shipping';
export type PromotionAction = 'activate' | 'pause' | 'end';
interface PromotionEnums {
	kind: PromotionKind;
	audience: PromotionAudience;
	scope: PromotionScope;
	reward: PromotionReward;
}

export type PublicPromotion = Omit<
	Strict<
		Schemas['PublicPromotionResponse'],
		'code' | 'max_discount' | 'per_customer_limit' | 'ends_at' | 'used_percent'
	>,
	keyof PromotionEnums
> &
	PromotionEnums;
export type AppliedPromotion = Strict<Schemas['AppliedPromotionResponse']>;
/** Why a voucher does not apply. */
export type PromotionReason = NonNullable<Schemas['RejectedVoucherResponse']['reason']>;
export type RejectedVoucher = Strict<Schemas['RejectedVoucherResponse']>;
export type PromotionPricing = Omit<
	Strict<Schemas['PromotionPricingResponse']>,
	'applied' | 'rejected'
> & { applied: AppliedPromotion[]; rejected: RejectedVoucher[] };
export type VoucherChoice = PublicPromotion & {
	/** Empty when it applies; needs_delivery can be picked before a delivery is chosen. */
	reason: PromotionReason | '';
	missing_amount: string;
	missing_quantity: number;
	/** What it takes off on its own. */
	saving: string;
};
export type PromotionHint = PublicPromotion & { missing_amount: string; missing_quantity: number };
export interface CartPromotions {
	discount: string;
	/** Subtotal less discount, before delivery. */
	total: string;
	applied: AppliedPromotion[];
	/** The automatic cut on shipping the cart already earned. */
	free_shipping: PublicPromotion | null;
	/** The automatic promotion the cart is closest to. */
	hint: PromotionHint | null;
}

export interface PromotionTarget {
	id: string;
	name: string;
}
export type PromotionTranslation = { name: string; description?: string };
export type Promotion = Omit<
	Strict<
		Schemas['AdminPromotionResponse'],
		'max_discount' | 'per_customer_limit' | 'usage_limit' | 'ends_at'
	>,
	| keyof PromotionEnums
	| 'state'
	| 'status'
	| 'translations'
	| 'categories'
	| 'products'
	| 'excluded'
	| 'customers'
> &
	PromotionEnums & {
		state: PromotionState;
		status: 'draft' | 'active' | 'paused' | 'ended';
		translations: Translations<PromotionTranslation>;
		/** The targets are empty in lists. */
		categories: PromotionTarget[];
		products: PromotionTarget[];
		excluded: PromotionTarget[];
		customers: PromotionTarget[];
	};
export interface PromotionInput extends PromotionEnums {
	name: string;
	description: string;
	translations: Translations<PromotionTranslation>;
	/** RFC 3339; ends_at null: until ended by hand. */
	starts_at: string;
	ends_at: string | null;
	priority: number;
	is_combinable: boolean;
	is_listed: boolean;
	tier_ids: string[];
	customer_ids: string[];
	category_ids: string[];
	product_ids: string[];
	excluded_ids: string[];
	min_spend: string | null;
	min_quantity: number;
	percent: string | null;
	amount: string | null;
	max_discount: string | null;
	buy_quantity: number;
	get_quantity: number;
	usage_limit: number | null;
	per_customer_limit: number | null;
	/** Read only when creating. */
	code?: string;
	activate?: boolean;
}
export interface PromotionListQuery {
	q?: string;
	state?: PromotionState[];
	kind?: PromotionKind[];
	page?: number;
	limit?: number;
}
export type Voucher = Strict<Schemas['VoucherResponse'], 'usage_limit'>;
export interface AddVouchersInput {
	code?: string;
	/** Random codes, at most 1000, each after prefix. */
	count?: number;
	prefix?: string;
	usage_limit: number | null;
}
export type PromotionOrder = Omit<Strict<Schemas['PromotionOrderResponse']>, 'order_status'> & {
	order_status: OrderStatus;
};

// Sales report (admin dashboard)
export type SalesReportDays = 7 | 30 | 90;
export type SalesTotals = Strict<Schemas['SalesTotalsResponse']>;
export type SalesDay = Strict<Schemas['SalesDayResponse']>;
export type TopProduct = Strict<Schemas['TopProductResponse']>;
export type SalesReport = Omit<
	Strict<Schemas['SalesReportResponse']>,
	'days' | 'today' | 'yesterday' | 'period' | 'previous' | 'daily' | 'top_products'
> & {
	days: SalesReportDays;
	today: SalesTotals;
	yesterday: SalesTotals;
	period: SalesTotals;
	previous: SalesTotals;
	daily: SalesDay[];
	top_products: TopProduct[];
};

// Reports by period (server RFC 0014)
export type ReportPeriod = Strict<Schemas['PeriodResponse']>;
export type ExpenseTotal = Strict<Schemas['ExpenseTotalResponse']>;
export type ProfitFigures = Omit<Strict<Schemas['ProfitFiguresResponse']>, 'expense_categories'> & {
	expense_categories: ExpenseTotal[];
};
export type ProfitReport = {
	period: ReportPeriod;
	now: ProfitFigures;
	previous_period: ReportPeriod;
	previous: ProfitFigures;
	tax_enabled: boolean;
};
export type StockValueRow = Strict<Schemas['StockValueRowResponse']>;
export type StockValueReport = Omit<
	Strict<Schemas['StockValueReportResponse']>,
	'warehouses' | 'categories'
> & { warehouses: StockValueRow[]; categories: StockValueRow[] };
export type SupplierPurchases = Strict<Schemas['SupplierPurchasesResponse']>;
export type PurchaseReport = Omit<
	Strict<Schemas['PurchaseReportResponse']>,
	'period' | 'suppliers'
> & { period: ReportPeriod; suppliers: SupplierPurchases[] };
export type DebtAging = Strict<Schemas['DebtAgingResponse']>;
export type SupplierDebt = Omit<Strict<Schemas['SupplierDebtResponse']>, 'debt'> & {
	debt: DebtAging;
};
export type PayableAgingReport = { total: DebtAging; suppliers: SupplierDebt[] };
export type ChannelFees = Strict<Schemas['ChannelFeesResponse']>;
export type GatewayFeeReport = Omit<
	Strict<Schemas['GatewayFeeReportResponse']>,
	'period' | 'channels'
> & { period: ReportPeriod; channels: ChannelFees[] };

export type ReportColumn = Strict<Schemas['ReportColumnResponse']>;
export type ReportGroup = NonNullable<Schemas['TableReportResponse']['group']>;
/** Values are text: numbers as decimals, empty when there is none. */
export type TableReport = Omit<
	Strict<Schemas['TableReportResponse']>,
	'period' | 'columns' | 'pagination'
> & { period: ReportPeriod; columns: ReportColumn[]; pagination: Pagination };

/** Where sales are made; '' is everywhere. */
export type SalesChannel = '' | 'online' | 'store' | 'shopee';

// Sales in a store (server RFC 0029)

export type StoreSaleStatus = 'draft' | 'posted' | 'cancelled' | 'voided';
/** On credit nothing, or only a down payment, is paid now. */
export type StorePayment = MoneyMethod | 'credit';
export type MoneyMethod = 'cash' | 'transfer' | 'qris';
export type StoreItem = Omit<Strict<Schemas['StoreItemResponse'], 'image_url'>, 'units'> & {
	units: Strict<Schemas['StoreItemUnitResponse']>[];
};
export type StoreSaleInput = Schemas['StoreSaleRequest'];
export type StoreSaleReturnInput = Schemas['StoreSaleReturnRequest'];
export type StoreSaleLine = Omit<
	Strict<Schemas['StoreSaleLineResponse']>,
	'item' | 'discount_kind'
> & { item: DocItem; discount_kind: DiscountKind };
export type StoreSaleReturn = Omit<Strict<Schemas['StoreSaleReturnResponse']>, 'lines'> & {
	lines: Strict<Schemas['StoreSaleReturnLineResponse']>[];
};
export type StoreSale = Omit<
	Strict<
		Schemas['StoreSaleResponse'],
		| 'number'
		| 'sold_at'
		| 'received_amount'
		| 'posted_at'
		| 'voided_at'
		| 'customer_id'
		| 'due_date'
	>,
	'status' | 'discount_kind' | 'payment_method' | 'lines' | 'returns' | 'payments'
> & {
	payments: SalePayment[];
	status: StoreSaleStatus;
	discount_kind: DiscountKind;
	payment_method: StorePayment;
	lines: StoreSaleLine[];
	returns: StoreSaleReturn[];
};
export type StoreSaleSummary = Omit<
	Strict<Schemas['StoreSaleSummaryResponse'], 'number' | 'due_date'>,
	'status' | 'payment_method'
> & { status: StoreSaleStatus; payment_method: StorePayment };
export interface StoreSaleQuery {
	status?: StoreSaleStatus[];
	payment_method?: StorePayment[];
	/** Only sales not fully paid. */
	owing?: boolean;
	customer_id?: string;
	from?: string;
	to?: string;
	search?: string;
	page?: number;
	limit?: number;
}

export type SalePayment = Omit<Strict<Schemas['SalePaymentResponse']>, 'method'> & {
	method: MoneyMethod;
};

/** A customer as the store sale form offers them. */
export type PickCustomer = Strict<Schemas['PickCustomerResponse'], 'credit_limit'>;
/** With what the store keeps about them. */
export type StoreCustomer = Strict<Schemas['StoreCustomerResponse'], 'credit_limit'>;
export type CustomerInput = Schemas['CustomerRequest'];
export type Receivable = Strict<Schemas['ReceivableResponse']>;
export type Receivables = Omit<Strict<Schemas['ReceivablesResponse']>, 'list'> & {
	list: Receivable[];
};
export type OpenSale = Strict<Schemas['OpenSaleResponse']>;
export interface CustomerDebt {
	customer: StoreCustomer;
	sales: OpenSale[];
}
export type ReceivablePaymentInput = Schemas['ReceivablePaymentRequest'];
export type ReceivablePayment = Omit<
	Strict<Schemas['ReceivablePaymentResponse']>,
	'method' | 'status' | 'allocations'
> & {
	method: MoneyMethod;
	status: 'posted' | 'voided';
	allocations: Strict<Schemas['ReceivableAllocationResponse']>[];
};
export interface ReceivablePaymentQuery {
	status?: ReceivablePayment['status'][];
	customer_id?: string;
	search?: string;
	page?: number;
	limit?: number;
}

// Accounting (server RFC 0017). Amounts may have cents: "1234.5".

export type LedgerAccountType = NonNullable<Schemas['LedgerAccountResponse']['type']>;
export type LedgerAccount = Strict<Schemas['LedgerAccountResponse']>;
/** cash_bank only when editing one: they are added under Cash & Bank. */
export type LedgerAccountInput = Omit<Schemas['LedgerAccountRequest'], 'type'> & {
	type: LedgerAccountType;
};
export type LedgerLink = Strict<Schemas['LedgerLinkResponse']>;
export type LedgerFailure = Strict<Schemas['LedgerFailureResponse']>;
export type LedgerState = Omit<
	Strict<Schemas['LedgerStateResponse'], 'start_date' | 'started_at' | 'closed_through'>,
	'failures' | 'missing'
> & { failures: LedgerFailure[]; missing: LedgerFailure[] };
export type LedgerYear = Strict<Schemas['LedgerYearResponse'], 'closed_at' | 'journal_id'>;
/** What one month earned and cost; month is yyyy-mm. */
export type LedgerMonth = Strict<Schemas['LedgerMonthResponse']>;
export type LedgerCloseCheck = Strict<Schemas['LedgerCloseCheckResponse'], 'month'>;

export type JournalSource = NonNullable<Schemas['JournalResponse']['source']>;
export type JournalLine = Strict<Schemas['JournalLineResponse'], 'branch_id'>;
/** lines are empty in a list. */
export type Journal = Omit<
	Strict<Schemas['JournalResponse'], 'source_id' | 'reverses_id' | 'reversed_by_id'>,
	'lines'
> & { lines: JournalLine[] };
export type JournalInput = Schemas['JournalRequest'];
export type JournalList = Omit<Strict<Schemas['JournalListResponse']>, 'list'> & {
	list: Journal[];
};
export interface JournalQuery {
	source?: JournalSource[];
	search?: string;
	from?: string;
	to?: string;
	page?: number;
	limit?: number;
}

export type LedgerEntry = Omit<Strict<Schemas['LedgerEntryResponse'], 'source_id'>, 'source'> & {
	source: JournalSource;
};
export type AccountLedger = Omit<
	Strict<Schemas['AccountLedgerResponse']>,
	'account' | 'period' | 'entries'
> & { account: LedgerAccount; period: ReportPeriod; entries: LedgerEntry[] };

export type TrialBalanceRow = Strict<Schemas['TrialBalanceRowResponse']>;
export type TrialBalance = Omit<Strict<Schemas['TrialBalanceResponse']>, 'period' | 'rows'> & {
	period: ReportPeriod;
	rows: TrialBalanceRow[];
};
export type StatementRow = Strict<Schemas['StatementRowResponse']>;
export type StatementGroup = { type: LedgerAccountType; rows: StatementRow[]; total: string };
export type IncomeStatement = Omit<
	Strict<Schemas['IncomeStatementResponse']>,
	'period' | 'groups' | 'branches'
> & { period: ReportPeriod; groups: StatementGroup[]; branches: BranchProfit[] };
export type BranchProfit = Strict<Schemas['BranchProfitResponse']>;
export type BalanceSheet = Omit<
	Strict<Schemas['BalanceSheetResponse']>,
	'assets' | 'liabilities' | 'equity'
> & { assets: StatementGroup[]; liabilities: StatementGroup[]; equity: StatementGroup };
export type CashFlowGroup = { rows: StatementRow[]; total: string };
export type LedgerCashFlow = Omit<
	Strict<Schemas['LedgerCashFlowResponse']>,
	'period' | 'operating' | 'investing' | 'financing'
> & {
	period: ReportPeriod;
	operating: CashFlowGroup;
	investing: CashFlowGroup;
	financing: CashFlowGroup;
};

// Store identity & SEO (server RFC 0013). Empty strings mean "not set".

export type StoreProfile = Omit<Strict<Schemas['StoreProfileBody']>, 'translations'> & {
	translations: Translations<Strict<Schemas['StoreProfileTranslation']>>;
};
export type StoreSeo = Omit<Strict<Schemas['StoreSEOBody']>, 'translations'> & {
	translations: Translations<Strict<Schemas['StoreSEOTranslation']>>;
};
/** The store's bank accounts that shoppers may send money to (server RFC 0030). */
export type TransferAccount = Strict<Schemas['TransferAccountResponse']>;
export type TransferSettings = Omit<Strict<Schemas['TransferSettingsResponse']>, 'accounts'> & {
	accounts: TransferAccount[];
};
export type TransferSettingsInput = Required<Schemas['TransferSettingsRequest']>;
export type StorefrontSettings = Strict<Schemas['StorefrontSettingsBody']>;
/** The store in one language, for the storefront. */
export type PublicStore = Omit<Strict<Schemas['PublicStoreResponse']>, 'seo'> & {
	seo: Strict<Schemas['PublicStoreSEO']>;
};

// Email (server RFC 0020)

export type MailStatus = Omit<Strict<Schemas['MailStatusResponse']>, 'mailbox_url'> & {
	mailbox_url?: string;
};
export type EmailLog = Strict<Schemas['EmailResponse'], 'order_no' | 'sent_at'>;
export type EmailKind = EmailLog['kind'];
export type EmailStatus = EmailLog['status'];
export interface EmailListQuery {
	q?: string;
	status?: EmailStatus[];
	page?: number;
	limit?: number;
}

// Importing CSV files (server RFC 0024)

export type ImportKind =
	'categories' | 'products' | 'suppliers' | 'stock-adjustments' | 'stock-opnames';
/** What a new stock document needs beside its lines. */
export type ImportFields = { warehouse_id?: string; business_date?: string; notes?: string };
export type ImportColumn = Strict<Schemas['ImportColumnResponse']>;
export type ImportTemplate = { columns: ImportColumn[]; rows: string[][] };
export type ImportRow = Omit<Strict<Schemas['ImportRowResponse']>, 'values'> & {
	values: Record<string, string>;
};
export type ImportResult = Omit<Strict<Schemas['ImportResponse']>, 'rows'> & { rows: ImportRow[] };

// Backups and deleting data (server RFC 0025)

export type Backup = Strict<Schemas['BackupResponse']>;
export type DataJob = Omit<
	Strict<Schemas['DataJobResponse'], 'finished_at'>,
	'scope' | 'backup' | 'error' | 'images'
> &
	Pick<Schemas['DataJobResponse'], 'scope' | 'backup' | 'error'> & {
		images?: Strict<Schemas['ImageMoveResponse']>;
	};
export type BackupList = {
	list: Backup[];
	keep_daily: number;
	job: DataJob | null;
	/** The copies in object storage, null when none are kept. */
	copies: Strict<Schemas['BackupCopiesResponse'], 'at'> | null;
};
export type PurgeInput = Required<Schemas['PurgeRequest']>;
export type PurgeScope = PurgeInput['scope'];
export type PurgeCount = Strict<Schemas['PurgeCountResponse']>;
export type PurgePreview = Omit<Strict<Schemas['PurgePreviewResponse']>, 'counts' | 'cash'> & {
	counts: PurgeCount[];
	cash: Strict<Schemas['PurgeCashResponse']>[];
};

// Shops on a marketplace (server RFC 0031)

export type MarketplaceMode = 'simulator' | 'sandbox' | 'production';
export type MarketplaceApp = Omit<Strict<Schemas['MarketplaceAppResponse']>, 'mode'> & {
	mode: MarketplaceMode;
};
export type MarketplaceAppInput = Schemas['MarketplaceAppRequest'];
export type MarketplaceConnectInput = Schemas['MarketplaceConnectRequest'];
export type MarketplaceShop = Omit<
	Strict<
		Schemas['MarketplaceShopResponse'],
		'synced_at' | 'products_synced_at' | 'last_error_at' | 'bank_account_id'
	>,
	'mode' | 'status'
> & { mode: MarketplaceMode; status: 'connected' | 'expired' | 'disconnected' };
export type MarketplaceShopInput = Schemas['MarketplaceShopRequest'];

export type MarketplaceListing = Omit<
	Strict<Schemas['MarketplaceListingResponse'], 'variant_id' | 'stock'>,
	'status'
> & { status: 'active' | 'inactive' | 'deleted' };
export type MarketplaceListings = Omit<Strict<Schemas['MarketplaceListingsResponse']>, 'items'> & {
	items: MarketplaceListing[];
};
export interface MarketplaceListingQuery {
	shop_id?: string;
	mapped?: boolean;
	search?: string;
	page?: number;
	limit?: number;
}
export type MarketplaceMapInput = { variant_id?: string | null; automatic?: boolean };

export type MarketplaceOrderStatus =
	'unpaid' | 'to_ship' | 'packed' | 'shipped' | 'delivered' | 'completed' | 'cancelled';
/** Why an order does not move stock. */
export type MarketplaceHold = '' | 'unmapped' | 'stock' | 'external';
export type MarketplaceOrderLine = Strict<Schemas['MarketplaceOrderLineResponse'], 'variant_id'>;
export type MarketplaceOrderSummary = Omit<
	Strict<Schemas['MarketplaceOrderSummaryResponse'], 'payout'>,
	'status' | 'hold' | 'lines'
> & { status: MarketplaceOrderStatus; hold: MarketplaceHold; lines: MarketplaceOrderLine[] };
export type MarketplaceOrders = Omit<Strict<Schemas['MarketplaceOrdersResponse']>, 'items'> & {
	items: MarketplaceOrderSummary[];
};
export type MarketplaceOrderEvent = Strict<Schemas['MarketplaceOrderEventResponse']>;
export type MarketplaceReturn = Omit<Strict<Schemas['MarketplaceReturnResponse']>, 'lines'> & {
	lines: Strict<Schemas['MarketplaceReturnLineResponse']>[];
};
export type MarketplaceOrder = Omit<
	Strict<
		Schemas['MarketplaceOrderResponse'],
		'payout' | 'paid_at' | 'completed_at' | 'cancelled_at' | 'booked_at' | 'settled_at'
	>,
	'status' | 'hold' | 'lines' | 'stock_state' | 'fee_details' | 'returns' | 'events'
> & {
	status: MarketplaceOrderStatus;
	hold: MarketplaceHold;
	lines: MarketplaceOrderLine[];
	stock_state: 'none' | 'reserved' | 'issued';
	fee_details: Record<string, string>;
	returns: MarketplaceReturn[];
	events: MarketplaceOrderEvent[];
};
export interface MarketplaceOrderQuery {
	shop_id?: string;
	status?: MarketplaceOrderStatus[];
	attention?: boolean;
	from?: string;
	to?: string;
	search?: string;
	page?: number;
	limit?: number;
}
export type MarketplaceReturnInput = Schemas['MarketplaceReturnRequest'];

/** What moved the seller's balance at Shopee. */
export type MarketplaceWalletKind =
	'order' | 'ads' | 'affiliate' | 'adjustment' | 'withdrawal' | 'withdrawal_cancelled' | 'other';
/** `open` waits for staff; `matched` needs no booking of its own. */
export type MarketplaceWalletState = 'open' | 'booked' | 'matched' | 'ignored';
export type MarketplaceWalletEntry = Omit<
	Strict<Schemas['MarketplaceWalletEntryResponse'], 'cash_transaction_id'>,
	'kind' | 'state'
> & { kind: MarketplaceWalletKind; state: MarketplaceWalletState };
export type MarketplaceWalletAccount = Strict<
	Schemas['MarketplaceWalletAccountResponse'],
	'theirs' | 'read_at'
>;
export type MarketplaceWallet = Omit<
	Strict<Schemas['MarketplaceWalletResponse']>,
	'accounts' | 'items'
> & { accounts: MarketplaceWalletAccount[]; items: MarketplaceWalletEntry[] };
export interface MarketplaceWalletQuery {
	shop_id?: string;
	state?: MarketplaceWalletState;
	kind?: MarketplaceWalletKind;
	page?: number;
	limit?: number;
}
export type MarketplaceWalletBookInput = Schemas['MarketplaceWalletBookRequest'];
