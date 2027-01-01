import type { Request } from './client';
import type { Locale } from './locale';
import type {
	AdminCancelOrderInput,
	AdminOrder,
	AdminOrderList,
	AdminOrderListQuery,
	CheckoutDestination,
	CheckoutQuote,
	LoyaltySettings,
	NumberFormat,
	NumberFormatInput,
	Order,
	OrderedItem,
	OrderDriverStatus,
	OrderList,
	OrderReview,
	ReviewInput,
	ReviewSettings,
	OrderNumberFormat,
	OrderTab,
	PaymentOptions,
	PlacedOrder,
	PlaceOrderInput,
	ShipmentChoice,
	ShipOrderInput,
	TrackShipmentInput,
	StorefrontSettings,
	StoreProfile,
	StoreSeo,
	TransferSettings,
	TransferSettingsInput,
	RefundDoneInput,
	Bank,
	BankAccountInput,
	RefundAccountInput,
	RefundListQuery,
	RefundRow,
	ListResult
} from './types';

const enc = encodeURIComponent;

/**
 * Checkout and orders (server RFC 0004 §4–5), called by the front server only.
 * Like the cart, a guest passes the cart token; a signed-in customer's client
 * also sends the session. A guest opens an order with its access token.
 */
export function checkoutApi(request: Request) {
	const headers = (cartToken?: string | null, extra?: Record<string, string>) => ({
		...(cartToken ? { 'X-Cart-Token': cartToken } : {}),
		...extra
	});
	return {
		/** Delivery options; no destination quotes pick-up only. */
		quote: (
			dest: CheckoutDestination & { voucher_codes?: string[]; shipments?: ShipmentChoice[] },
			cartToken?: string | null,
			locale?: Locale
		) =>
			request<CheckoutQuote>('/v1/checkout/quote', {
				method: 'POST',
				body: dest,
				headers: headers(cartToken),
				query: { locale }
			}),
		paymentMethods: () => request<PaymentOptions>('/v1/checkout/payment-methods'),
		/** idempotencyKey: one per checkout attempt; a retry with it returns the same order. */
		place: (
			input: PlaceOrderInput,
			idempotencyKey: string,
			cartToken?: string | null,
			locale?: Locale
		) =>
			request<PlacedOrder>('/v1/checkout/orders', {
				method: 'POST',
				body: input,
				headers: headers(cartToken, { 'Idempotency-Key': idempotencyKey }),
				query: { locale }
			})
	};
}

export function ordersApi(request: Request) {
	const headers = (orderToken?: string | null) =>
		orderToken ? { 'X-Order-Token': orderToken } : undefined;
	return {
		/** Who brings the order now; the position only while they head to this address. */
		driver: (orderNo: string, orderToken?: string | null) =>
			request<OrderDriverStatus>(`/v1/orders/${enc(orderNo)}/driver`, {
				headers: headers(orderToken)
			}),
		get: (orderNo: string, orderToken?: string | null) =>
			request<Order>(`/v1/orders/${enc(orderNo)}`, { headers: headers(orderToken) }),
		/** One item as it was when the order was placed, beside its price now. */
		item: (orderNo: string, variantId: string, orderToken?: string | null, locale?: Locale) =>
			request<OrderedItem>(`/v1/orders/${enc(orderNo)}/items/${enc(variantId)}`, {
				headers: headers(orderToken),
				query: { locale }
			}),
		/**
		 * Cancels an order that is not being packed yet; later it only asks, and
		 * the order comes back with a pending cancel_request. reason and
		 * refund_account are required once the order is paid.
		 */
		cancel: (
			orderNo: string,
			orderToken?: string | null,
			input: { reason?: string; refund_account?: RefundAccountInput } = {}
		) =>
			request<Order>(`/v1/orders/${enc(orderNo)}/cancel`, {
				method: 'POST',
				body: input,
				headers: headers(orderToken)
			}),
		/** Says, or corrects, where a pending refund goes. */
		setRefundAccount: (orderNo: string, input: RefundAccountInput, orderToken?: string | null) =>
			request<Order>(`/v1/orders/${enc(orderNo)}/refund-account`, {
				method: 'PUT',
				body: input,
				headers: headers(orderToken)
			}),
		/**
		 * Starts a payment, or returns the open one when the method is the same or
		 * left out. redirect_url is empty when the order now has a code to pay with.
		 */
		pay: (orderNo: string, orderToken?: string | null, method?: string, locale?: Locale) =>
			request<{ redirect_url: string }>(`/v1/orders/${enc(orderNo)}/pay`, {
				method: 'POST',
				body: { payment_method: method ?? '' },
				headers: headers(orderToken),
				query: { locale }
			}),
		/** Sends the picture of a bank transfer (form: proof, sender_name); the store then checks it. */
		submitTransfer: (orderNo: string, form: FormData, orderToken?: string | null) =>
			request<Order>(`/v1/orders/${enc(orderNo)}/transfer`, {
				method: 'POST',
				body: form,
				headers: headers(orderToken),
				timeoutMs: 60_000
			}),
		/** The shopper confirms a delivered order arrived; it is completed. */
		complete: (orderNo: string, orderToken?: string | null) =>
			request<Order>(`/v1/orders/${enc(orderNo)}/complete`, {
				method: 'POST',
				headers: headers(orderToken)
			}),
		/** Writes or changes the review of an item of a completed order. */
		review: (orderNo: string, variantId: string, input: ReviewInput, orderToken?: string | null) =>
			request<OrderReview>(`/v1/orders/${enc(orderNo)}/items/${enc(variantId)}/review`, {
				method: 'PUT',
				body: input,
				headers: headers(orderToken)
			}),
		/** The signed-in customer's orders, newest first; q matches order number or product name. */
		mine: (opts: { page?: number; limit?: number; tab?: OrderTab; q?: string } = {}) =>
			request<OrderList>('/v1/account/orders', {
				query: {
					page: opts.page ?? 1,
					limit: opts.limit ?? 20,
					tab: opts.tab,
					q: opts.q || undefined
				}
			})
	};
}

export function adminOrdersApi(request: Request) {
	const path = (no: string, action = '') => `/v1/admin/orders/${enc(no)}${action}`;
	const post = (no: string, action: string, body?: unknown) =>
		request<AdminOrder>(path(no, action), { method: 'POST', body });
	return {
		list: (q: AdminOrderListQuery = {}) =>
			request<AdminOrderList>('/v1/admin/orders', {
				query: {
					...q,
					q: q.q || undefined,
					needs_refund: q.needs_refund ? 'true' : undefined,
					cancel_requested: q.cancel_requested ? 'true' : undefined,
					transfer_review: q.transfer_review ? 'true' : undefined
				}
			}),
		get: (orderNo: string) => request<AdminOrder>(path(orderNo)),
		/** PAID → PROCESSING. */
		process: (orderNo: string) => post(orderNo, '/process'),
		/** PROCESSING → SHIPPED with the tracking number. */
		ship: (orderNo: string, input: ShipOrderInput) => post(orderNo, '/ship', input),
		/** Asks the provider's courier to collect a packed order; safe to repeat after no answer. */
		bookCourier: (orderNo: string) => post(orderNo, '/courier'),
		/** Before the parcel is collected. */
		cancelCourier: (orderNo: string, reason: string) =>
			post(orderNo, '/courier/cancel', { reason }),
		refreshCourier: (orderNo: string) => post(orderNo, '/courier/refresh'),
		updateTracking: (orderNo: string, trackingNo: string) =>
			request<AdminOrder>(path(orderNo, '/shipment'), {
				method: 'PUT',
				body: { tracking_no: trackingNo }
			}),
		/** Adds a step of a parcel the store's own courier carries. */
		track: (orderNo: string, input: TrackShipmentInput) => post(orderNo, '/shipment/events', input),
		/** SHIPPED → DELIVERED, or a pick-up order collected. */
		deliver: (orderNo: string) => post(orderNo, '/deliver'),
		cancel: (orderNo: string, input: AdminCancelOrderInput) => post(orderNo, '/cancel', input),
		/** Cancels as the shopper asked; restock puts the items back on hand. */
		approveCancel: (orderNo: string, restock: boolean) =>
			post(orderNo, '/cancel-request/approve', { restock }),
		/** The order goes on; the shopper reads the reason. */
		rejectCancel: (orderNo: string, reason: string) =>
			post(orderNo, '/cancel-request/reject', { reason }),
		/** The transfer is on the bank statement; amount only when it is not what was asked. */
		receiveTransfer: (orderNo: string, amount?: string) =>
			post(orderNo, '/transfer/receive', amount ? { amount } : {}),
		/** The money was not found: the shopper reads why and gets new time. */
		rejectTransfer: (orderNo: string, reason: string) =>
			post(orderNo, '/transfer/reject', { reason }),
		refundDone: (orderNo: string, input: RefundDoneInput) => post(orderNo, '/refund-done', input),
		/** For a shopper who tells the store by phone. */
		setRefundAccount: (orderNo: string, input: BankAccountInput) =>
			request<AdminOrder>(path(orderNo, '/refund-account'), { method: 'PUT', body: input }),
		/** The transfer failed: the shopper reads why and gives another account. */
		rejectRefundAccount: (orderNo: string, reason: string) =>
			post(orderNo, '/refund-account/reject', { reason }),
		refunds: (q: RefundListQuery = {}) =>
			request<ListResult<RefundRow>>('/v1/admin/refunds', {
				query: { ...q, q: q.q || undefined }
			}),
		banks: () => request<Bank[]>('/v1/banks')
	};
}

export function adminSettingsApi(request: Request) {
	return {
		store: () => request<StoreProfile>('/v1/admin/settings/store'),
		saveStore: (input: StoreProfile) =>
			request<StoreProfile>('/v1/admin/settings/store', { method: 'PUT', body: input }),
		/** Catalog mode and links to other online shops. */
		storefront: () => request<StorefrontSettings>('/v1/admin/settings/storefront'),
		saveStorefront: (input: StorefrontSettings) =>
			request<StorefrontSettings>('/v1/admin/settings/storefront', { method: 'PUT', body: input }),
		bankTransfer: () => request<TransferSettings>('/v1/admin/settings/bank-transfer'),
		saveBankTransfer: (input: TransferSettingsInput) =>
			request<TransferSettings>('/v1/admin/settings/bank-transfer', { method: 'PUT', body: input }),
		seo: () => request<StoreSeo>('/v1/admin/settings/seo'),
		saveSeo: (input: StoreSeo) =>
			request<StoreSeo>('/v1/admin/settings/seo', { method: 'PUT', body: input }),
		loyalty: () => request<LoyaltySettings>('/v1/admin/settings/loyalty'),
		/** Tiers without an id are new. */
		saveLoyalty: (input: LoyaltySettings) =>
			request<LoyaltySettings>('/v1/admin/settings/loyalty', { method: 'PUT', body: input }),
		reviews: () => request<ReviewSettings>('/v1/admin/settings/reviews'),
		saveReviews: (input: ReviewSettings) =>
			request<ReviewSettings>('/v1/admin/settings/reviews', { method: 'PUT', body: input }),
		orderNumber: () => request<OrderNumberFormat>('/v1/admin/settings/order-number'),
		saveOrderNumber: (input: OrderNumberFormat) =>
			request<OrderNumberFormat>('/v1/admin/settings/order-number', { method: 'PUT', body: input }),
		numbering: () => request<NumberFormat[]>('/v1/admin/settings/numbering'),
		saveNumbering: (docType: string, input: NumberFormatInput) =>
			request<NumberFormat>(`/v1/admin/settings/numbering/${enc(docType)}`, {
				method: 'PUT',
				body: input
			})
	};
}
