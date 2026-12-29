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

export type CategoryTranslation = Strict<Schemas['CategoryTranslationResponse']>;
export type Category = Omit<Strict<Schemas['CategoryResponse'], 'parent_id'>, 'translations'> & {
	translations: Translations<CategoryTranslation>;
};
export type CategoryInput = Omit<Schemas['CategoryRequest'], 'translations'> & {
	translations?: Translations<Schemas['CategoryTranslationRequest']>;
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
	Strict<Schemas['ProductVariantResponse'], 'compare_at_price'>,
	'options'
> & { options: Record<string, string> };

export type ProductTranslation = Strict<Schemas['ProductTranslationResponse']>;
export type Product = Omit<
	Strict<Schemas['ProductResponse']>,
	'category' | 'status' | 'variants' | 'images' | 'translations'
> & {
	category: CategoryRef;
	status: ProductStatus;
	variants: ProductVariant[];
	images: ProductImage[];
	translations: Translations<ProductTranslation>;
};

export type ProductSummary = Omit<
	Strict<Schemas['ProductSummaryResponse'], 'compare_at_price' | 'image_url'>,
	'category' | 'status'
> & { category: CategoryRef; status: ProductStatus };

export type ProductInput = Omit<
	Schemas['ProductRequest'],
	'status' | 'variants' | 'images' | 'translations'
> & {
	status?: ProductStatus;
	variants: ProductVariantInput[];
	images?: Schemas['ProductImageRequest'][];
	translations?: Translations<Schemas['ProductTranslationRequest']>;
};
export type ProductVariantInput = Omit<Schemas['ProductVariantRequest'], 'compare_at_price'> & {
	compare_at_price?: string | null;
};
export type StockAdjustmentInput = Schemas['StockAdjustmentRequest'];

export type StockReason =
	'initial' | 'adjustment' | 'order_reserve' | 'order_commit' | 'order_release' | 'order_restock';
/** One ledger row; on_hand_after and reserved_after are the stock right after it. */
export type StockMovement = Omit<
	Strict<Schemas['StockMovementResponse'], 'ref_type' | 'ref_id'>,
	'reason' | 'ref_type'
> & { reason: StockReason; ref_type: 'order' | null };
export interface StockMovementList extends ListResult<StockMovement> {
	variant: Strict<Schemas['StockMovementVariantResponse']>;
}

// Stock module
export type StockLevel = 'low' | 'out';
export type StockSort = 'name' | 'available';
export type StockItem = Omit<
	Strict<Schemas['StockItemResponse'], 'image_url'>,
	'product_status'
> & {
	product_status: ProductStatus;
};
export interface StockList extends ListResult<StockItem> {
	counts: Strict<Schemas['StockCountsResponse']>;
	/** The most available stock that still counts as low. */
	low_at: number;
}
export interface StockListQuery {
	search?: string;
	level?: StockLevel;
	sort?: StockSort;
	page?: number;
	limit?: number;
}
/** A ledger row of any variant. */
export type StockLedgerRow = StockMovement & {
	variant_id: string;
	sku: string;
	variant_label: string;
	product_id: string;
	product_name: string;
};
export interface StockLedgerQuery {
	search?: string;
	reason?: StockReason;
	page?: number;
	limit?: number;
}

export interface ProductListQuery {
	search?: string;
	category_id?: string;
	status?: ProductStatus;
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
	'category' | 'variants' | 'images' | 'slugs'
> & {
	category: CategoryRef;
	variants: PublicProductVariant[];
	images: ProductImage[];
	slugs: Slugs;
};

export type PublicProductSummary = Omit<
	Strict<
		Schemas['PublicProductSummaryResponse'],
		'compare_at_price' | 'image_url' | 'flash_ends_at'
	>,
	'category' | 'slugs'
> & { category: CategoryRef; slugs: Slugs };

export interface PublicProductListQuery {
	locale?: Locale;
	/** Category slug in any language, including its sub-categories. */
	category?: string;
	q?: string;
	/** Only products with a struck-through price. */
	on_sale?: boolean;
	sort?: ProductSort;
	page?: number;
	limit?: number;
}

// Auth & account (server RFC 0006)

export type Admin = Strict<Schemas['AdminResponse'], 'last_login_at'>;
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
export type Cart = Omit<Strict<Schemas['CartResponse']>, 'items' | 'token'> & {
	items: CartItem[];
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
export type ShippingOption = Omit<Strict<Schemas['ShippingOptionResponse']>, 'kind'> & {
	kind: ShippingOptionKind;
};
export type PickupInfo = Strict<Schemas['PickupResponse']>;
export type CheckoutQuote = Omit<Strict<Schemas['CheckoutQuoteResponse'], 'pickup'>, 'options'> & {
	options: ShippingOption[];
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
	courier_code: string;
	service_code: string;
	/** The total shown to the shopper; PRICE_CHANGED (details.total) when it differs. */
	expected_total: string;
	note?: string;
};

export type OrderStatus =
	| 'PENDING_PAYMENT'
	| 'PAID'
	| 'PROCESSING'
	| 'SHIPPED'
	| 'DELIVERED'
	| 'COMPLETED'
	| 'EXPIRED'
	| 'CANCELLED';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';
export type OrderAddress = Strict<Schemas['OrderAddressResponse'], 'latitude' | 'longitude'>;
export type OrderItem = Strict<Schemas['OrderItemResponse'], 'image_url'>;
export type OrderPayment = Omit<
	Strict<Schemas['PaymentResponse'], 'method' | 'redirect_url' | 'paid_at'>,
	'status'
> & { status: PaymentStatus };
/** One status change of an order. */
export interface OrderHistoryEntry {
	status: OrderStatus;
	at: string;
}
/** The courier carrying the order; tracking_no may be empty for the store's own courier. */
export type Shipment = Strict<Schemas['ShipmentResponse']>;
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
	>,
	'status' | 'items' | 'address' | 'payment' | 'history' | 'pickup' | 'shipment'
> & {
	status: OrderStatus;
	items: OrderItem[];
	address: OrderAddress | null;
	payment: OrderPayment | null;
	shipment: Shipment | null;
	/** Every status the order has had, oldest first. */
	history: OrderHistoryEntry[];
	/** Where to collect a pick-up order; only on the order page. */
	pickup?: PickupInfo | null;
};
export type OrderTab = 'to_pay' | 'to_ship' | 'to_receive' | 'completed' | 'cancelled';
/** A page of the shopper's orders, with how many orders sit under every tab. */
export interface OrderList extends ListResult<Order> {
	counts: Record<OrderTab, number>;
}

// Orders (admin)

export type OrderActor = 'system' | 'customer' | 'admin';
export type AdminOrderAction =
	'process' | 'ship' | 'deliver' | 'cancel' | 'refund_done' | 'edit_tracking';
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
};
export interface AdminOrderListQuery {
	status?: OrderStatus;
	needs_refund?: boolean;
	/** Order number, contact name, email, phone or tracking number. */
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
	/** Payment page; empty when the gateway was unreachable (pay from the order page). */
	redirect_url: string;
}

// Shipping settings (admin)

export type Courier = Strict<Schemas['CourierResponse']>;
export type StoreCourierZone = Strict<Schemas['StoreCourierZoneResponse']>;
export type ShippingSettings = Omit<
	Strict<Schemas['ShippingSettingsResponse']>,
	'origin' | 'store_courier' | 'pickup' | 'couriers'
> & {
	origin: Strict<Schemas['ShippingOriginResponse'], 'latitude' | 'longitude'>;
	store_courier: Omit<Strict<Schemas['StoreCourierResponse']>, 'zones'> & {
		zones: StoreCourierZone[];
	};
	pickup: Strict<Schemas['StorePickupResponse']>;
	couriers: Courier[];
};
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
	enabled_couriers: string[];
	store_courier: {
		enabled: boolean;
		name: string;
		max_weight_gram: number;
		zones: { region_code: string; price: string; etd: string }[];
	};
	pickup: { enabled: boolean; name: string; address: string; hours: string; instructions: string };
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
