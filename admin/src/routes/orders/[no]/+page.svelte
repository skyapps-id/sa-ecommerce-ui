<script lang="ts">
	import { page } from '$app/state';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import BanIcon from '@lucide/svelte/icons/ban';
	import BikeIcon from '@lucide/svelte/icons/bike';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import ImageIcon from '@lucide/svelte/icons/image';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PackageCheckIcon from '@lucide/svelte/icons/package-check';
	import PackageOpenIcon from '@lucide/svelte/icons/package-open';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PrinterIcon from '@lucide/svelte/icons/printer';
	import TagIcon from '@lucide/svelte/icons/tag';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import { addMoney, promotionLine, subtractMoney, type AdminOrder } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AddressMapDialog from '#lib/components/orders/AddressMapDialog.svelte';
	import BillCard from '#lib/components/orders/BillCard.svelte';
	import CancelOrderDialog from '#lib/components/orders/CancelOrderDialog.svelte';
	import CancelRequestDialog from '#lib/components/orders/CancelRequestDialog.svelte';
	import CourierDialog from '#lib/components/orders/CourierDialog.svelte';
	import AssignDriverDialog from '#lib/components/delivery/AssignDriverDialog.svelte';
	import OrderTripPanel from '#lib/components/delivery/OrderTripPanel.svelte';
	import CourierPanel from '#lib/components/orders/CourierPanel.svelte';
	import RefundPanel from '#lib/components/orders/RefundPanel.svelte';
	import ShipmentStepDialog from '#lib/components/orders/ShipmentStepDialog.svelte';
	import TransferPanel from '#lib/components/orders/TransferPanel.svelte';
	import TrackingDialog from '#lib/components/orders/TrackingDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { itemCount, statusVariant } from '#lib/orders.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mo = $derived(m.orders);

	const no = $derived(page.params.no ?? '');
	const queryClient = useQueryClient();

	const orderQ = createQuery(() => ({
		queryKey: ['orders', 'detail', no],
		queryFn: () => api.admin.orders.get(no)
	}));
	const order = $derived(orderQ.data);
	/** Before promotions: what each took off has its own line. */
	const fullShipping = $derived(
		(order?.promotions ?? []).reduce(
			(sum, p) => addMoney(sum, p.shipping_discount),
			order?.shipping_cost ?? '0'
		)
	);

	function updated(o: AdminOrder) {
		queryClient.setQueryData(['orders', 'detail', no], o);
		queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
		queryClient.invalidateQueries({ queryKey: ['refunds'] });
	}

	// Process, deliver and collect only need a yes: one confirm dialog serves them.
	type Step = 'process' | 'deliver' | 'collect';
	let confirmStep = $state<Step | null>(null);
	let confirmOpen = $state(false);
	let shipOpen = $state(false);
	let trackOpen = $state(false);
	let assignOpen = $state(false);
	let trackingMode = $state<'ship' | 'edit'>('ship');
	let courierOpen = $state(false);
	let courierMode = $state<'book' | 'cancel'>('book');
	let cancelOpen = $state(false);
	let mapOpen = $state(false);
	let answerOpen = $state(false);
	let answerMode = $state<'approve' | 'reject'>('approve');

	const step = createMutation(() => ({
		mutationFn: (s: Step) =>
			s === 'process' ? api.admin.orders.process(no) : api.admin.orders.deliver(no),
		onSuccess: (o, s) => {
			toast.success(mo.done[s]);
			confirmOpen = false;
			updated(o);
		},
		onError: (e) => {
			confirmOpen = false;
			toast.error(errorMessage(e));
			orderQ.refetch();
		}
	}));

	function ask(s: Step) {
		confirmStep = s;
		confirmOpen = true;
	}

	const can = (o: AdminOrder, a: AdminOrder['next_actions'][number]) =>
		o.next_actions.includes(a) &&
		may(a === 'cancel' || a.endsWith('_cancel') ? 'order.cancel' : 'order.process');

	/** In the history a payment reads "paid", not "to process". */
	const historyText = (o: AdminOrder, s: AdminOrder['status']) =>
		s === 'PAID' ? mo.paidEvent : s === 'CONFIRMED' ? mo.confirmedEvent : statusText(o, s);

	const statusText = (o: Pick<AdminOrder, 'status' | 'is_pickup'>, s = o.status) =>
		(o.is_pickup && mo.pickupStatus[s as keyof typeof mo.pickupStatus]) || mo.status[s];

	const confirmText = $derived(
		confirmStep === 'process'
			? { title: mo.confirmProcess, text: mo.confirmProcessText }
			: confirmStep === 'collect'
				? { title: mo.confirmCollect, text: mo.confirmCollectText }
				: { title: mo.confirmDeliver, text: mo.confirmDeliverText }
	);

	/** The courier's own number is typed only when nobody is booked for it. */
	const byHand = $derived(
		!!order && (can(order, 'book_courier') || order.courier?.status === 'booked')
	);

	const nextStep = $derived.by(() => {
		const o = order;
		// The cancel request's own banner says what to do.
		if (!o || can(o, 'approve_cancel') || o.payment?.transfer?.status === 'submitted') return '';
		switch (o.status) {
			case 'PAID':
			case 'CONFIRMED':
			case 'PENDING_PAYMENT':
				return mo.nextStep[o.status];
			case 'SHIPPED':
				if (o.trip?.status === 'on_road') return mo.nextStep.SHIPPED_TRIP(o.trip.driver_name);
				if (o.trip?.stop_status === 'failed') return mo.nextStep.SHIPPED_FAILED;
				return o.courier_code === 'store' ? mo.nextStep.SHIPPED_STORE : mo.nextStep.SHIPPED;
			case 'PROCESSING':
				return o.is_pickup
					? mo.nextStep.PROCESSING_PICKUP
					: o.courier_code === 'store'
						? o.trip?.status === 'assigned'
							? mo.nextStep.PROCESSING_TRIP(o.trip.driver_name)
							: mo.nextStep.PROCESSING_STORE
						: o.courier?.status === 'booked'
							? mo.nextStep.PROCESSING_BOOKED
							: can(o, 'book_courier')
								? mo.nextStep.PROCESSING_BOOK
								: mo.nextStep.PROCESSING;
			case 'DELIVERED':
				return mo.nextStep.DELIVERED(mo.completeAfterDays);
			default:
				return '';
		}
	});

	// The server writes system notes as "kind: detail"; the kind is already the row's title.
	// Notes the row's title already says are hidden; payment notes keep the invoice.
	const SILENT_NOTES = new Set(['received', 'completed automatically', 'not paid in time']);
	const noteText = (note: string) =>
		note === 'delivered by courier'
			? mo.historyNote.courier
			: note === 'picked up by courier'
				? mo.historyNote.pickedUp
				: SILENT_NOTES.has(note)
					? ''
					: note
							.replace(/^transfer proof sent: .*$/, '')
							.replace(/^transfer received: (\d+)$/, (_, v: string) => formatRupiah(v))
							.replace(
								/^received by (.*), driver: /,
								(_, who: string) => `${mo.historyNote.receivedBy(who)} · `
							)
							.replace(
								/^(transfer not found|tracking number|refund done|needs refund|refund account|refund account refused|cancel requested|cancel rejected|courier booked|courier cancelled|parcel returned|paid|paid in cash|driver|paid after expiry): ?(-$)?/,
								''
							);

	const transferNote = (note: string) =>
		note.startsWith('transfer proof sent')
			? mo.transfer.proofSent
			: note.startsWith('transfer received')
				? mo.transfer.received
				: note.startsWith('transfer not found')
					? mo.transfer.notFound
					: '';

	const history = $derived([...(order?.admin_history ?? [])].reverse());

	const grams = (g: number) =>
		g >= 1000
			? `${new Intl.NumberFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', { maximumFractionDigits: 2 }).format(g / 1000)} kg`
			: `${g} g`;

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			toast.success(mo.copied);
		} catch {
			toast.error(text);
		}
	}
</script>

<Button href="/orders" variant="ghost" size="sm" class="-ml-2 w-fit">
	<ArrowLeftIcon aria-hidden="true" />
	{mo.title}
</Button>

{#if orderQ.isPending}
	<Skeleton class="h-8 w-64" />
	<Skeleton class="h-96 w-full" />
{:else if orderQ.isError}
	<div class="rounded-lg border py-10 text-center">
		<p class="text-destructive">{errorMessage(orderQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/orders">{mo.backToList}</Button>
	</div>
{:else if order}
	<PageHeader
		title={order.order_no}
		description={mo.subtitle(formatDateTime(order.created_at, locale.current))}
	>
		{#snippet actions()}
			<div class="flex flex-wrap justify-end gap-2">
				{#if can(order, 'cancel')}
					<Button
						variant="outline"
						class="text-destructive hover:text-destructive"
						onclick={() => (cancelOpen = true)}
					>
						<BanIcon aria-hidden="true" />
						{mo.actions.cancel}
					</Button>
				{/if}
				{#if can(order, 'edit_tracking')}
					<Button
						variant="outline"
						onclick={() => {
							trackingMode = 'edit';
							shipOpen = true;
						}}
					>
						<PencilIcon aria-hidden="true" />
						{mo.actions.edit_tracking}
					</Button>
				{/if}
				{#if order.invoice}
					<Button variant="outline" href="/orders/{order.order_no}/print?doc=invoice">
						<PrinterIcon aria-hidden="true" />
						{m.printing.invoice}
					</Button>
				{/if}
				{#if order.address && !['PENDING_PAYMENT', 'EXPIRED', 'CANCELLED'].includes(order.status)}
					<Button variant="outline" href="/orders/{order.order_no}/print?doc=label">
						<TagIcon aria-hidden="true" />
						{m.printing.label}
					</Button>
				{/if}
				{#if can(order, 'process')}
					<Button onclick={() => ask('process')}>
						<PackageOpenIcon aria-hidden="true" />
						{mo.actions.process}
					</Button>
				{/if}
				{#if can(order, 'book_courier')}
					<Button
						class="order-last"
						onclick={() => {
							courierMode = 'book';
							courierOpen = true;
						}}
					>
						<TruckIcon aria-hidden="true" />
						{mo.actions.book_courier}
					</Button>
				{/if}
				{#if can(order, 'ship')}
					<Button
						variant={byHand || order.next_actions.includes('assign_driver') ? 'outline' : 'default'}
						onclick={() => {
							trackingMode = 'ship';
							shipOpen = true;
						}}
					>
						{#if byHand}
							<PencilIcon aria-hidden="true" />
							{mo.actions.ship_manual}
						{:else}
							<TruckIcon aria-hidden="true" />
							{mo.actions.ship}
						{/if}
					</Button>
				{/if}
				{#if order.next_actions.includes('assign_driver') && may('delivery.manage')}
					<Button class="order-last" onclick={() => (assignOpen = true)}>
						<BikeIcon aria-hidden="true" />
						{mo.actions.assign_driver}
					</Button>
				{/if}
				{#if can(order, 'track')}
					<Button variant="outline" onclick={() => (trackOpen = true)}>
						<TruckIcon aria-hidden="true" />
						{mo.actions.track}
					</Button>
				{/if}
				{#if can(order, 'deliver')}
					<Button onclick={() => ask(order.is_pickup ? 'collect' : 'deliver')}>
						<PackageCheckIcon aria-hidden="true" />
						{order.is_pickup ? mo.actions.collect : mo.actions.deliver}
					</Button>
				{/if}
			</div>
		{/snippet}
	</PageHeader>

	<div class="flex flex-wrap items-center gap-2" aria-live="polite">
		<Badge variant={statusVariant(order.status)}>{statusText(order)}</Badge>
		{#if order.needs_refund}
			<Badge variant="destructive">{mo.needsRefund}</Badge>
		{/if}
		{#if order.branch}<BranchName name={order.branch.name} class="text-sm" />{/if}
		{#if nextStep}
			<span class="text-sm text-muted-foreground">{nextStep}</span>
		{/if}
	</div>

	{#if can(order, 'approve_cancel') && order.cancel_request}
		<div
			class="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
			role="status"
		>
			<div class="flex min-w-0 gap-3">
				<TriangleAlertIcon
					class="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400"
					aria-hidden="true"
				/>
				<div class="min-w-0">
					<p class="font-medium">{mo.cancelRequest.requestTitle}</p>
					<p class="mt-0.5 text-sm wrap-break-word">
						{mo.cancelRequest.requestReason}: {order.cancel_request.reason}
					</p>
					<p class="mt-0.5 text-sm text-muted-foreground">{mo.cancelRequest.requestHelp}</p>
				</div>
			</div>
			<div class="flex shrink-0 gap-2 max-sm:*:flex-1">
				<Button
					variant="outline"
					onclick={() => {
						answerMode = 'reject';
						answerOpen = true;
					}}
				>
					{mo.cancelRequest.reject}
				</Button>
				<Button
					variant="destructive"
					onclick={() => {
						answerMode = 'approve';
						answerOpen = true;
					}}
				>
					{mo.cancelRequest.approve}
				</Button>
			</div>
		</div>
	{/if}

	{#if order.payment?.transfer && order.next_actions.includes('receive_transfer')}
		<TransferPanel
			{order}
			payment={order.payment}
			transfer={order.payment.transfer}
			onDone={updated}
			onStale={() => orderQ.refetch()}
		/>
	{/if}

	{#if order.refund && order.refund.status !== 'done'}
		<RefundPanel {order} refund={order.refund} onDone={updated} />
	{/if}

	<div class="grid gap-4 lg:grid-cols-3">
		<div class="space-y-4 lg:col-span-2">
			<Card.Root>
				<Card.Header>
					<Card.Title>{mo.itemsTitle}</Card.Title>
					<Card.Description>
						{mo.itemCount(itemCount(order))} · {mo.weight(grams(order.total_weight_gram))}
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<ul class="divide-y">
						{#each order.items as it (it.variant_id)}
							<li class="flex gap-3 py-3 first:pt-0">
								<div
									class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted"
								>
									{#if it.image_url}
										<img
											src={it.image_url}
											alt=""
											class="size-full bg-white object-cover"
											loading="lazy"
										/>
									{:else}
										<ImageIcon class="size-4 text-muted-foreground" aria-hidden="true" />
									{/if}
								</div>
								<div class="min-w-0 flex-1">
									<p class="font-medium">{it.product_name}</p>
									<p class="text-xs text-muted-foreground">
										{#if it.variant_label}{it.variant_label} ·
										{/if}<span class="font-mono">{it.sku}</span>
									</p>
									<p class="mt-1 text-sm text-muted-foreground tabular-nums">
										{it.quantity} × {formatRupiah(it.price)}
									</p>
								</div>
								<p class="font-medium whitespace-nowrap tabular-nums">
									{formatRupiah(it.line_total)}
								</p>
							</li>
						{/each}
					</ul>
					<dl class="mt-2 space-y-1.5 border-t pt-3 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{mo.subtotal}</dt>
							<dd class="tabular-nums">{formatRupiah(order.subtotal)}</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{mo.shippingCost}</dt>
							<dd class="tabular-nums">{formatRupiah(fullShipping)}</dd>
						</div>
						{#each order.promotions as p (p.promotion_id + p.code)}
							<div class="flex justify-between gap-4">
								<dt class="min-w-0 text-muted-foreground">
									{promotionLine(p, locale.current).label}
									<a
										href="/promotions/{p.promotion_id}"
										class="block text-xs wrap-break-word hover:underline"
									>
										{promotionLine(p, locale.current).detail}
									</a>
								</dt>
								<dd class="whitespace-nowrap tabular-nums">
									-{formatRupiah(addMoney(p.discount, p.shipping_discount))}
								</dd>
							</div>
						{:else}
							{#if Number(order.discount) > Number(order.unique_code)}
								<div class="flex justify-between gap-4">
									<dt class="text-muted-foreground">{mo.discount}</dt>
									<dd class="tabular-nums">
										-{formatRupiah(subtractMoney(order.discount, order.unique_code))}
									</dd>
								</div>
							{/if}
						{/each}
						{#if Number(order.unique_code) > 0}
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">{mo.transfer.code}</dt>
								<dd class="tabular-nums">-{formatRupiah(order.unique_code)}</dd>
							</div>
						{/if}
						<div class="flex justify-between gap-4 border-t pt-2 text-base font-semibold">
							<dt>{mo.grandTotal}</dt>
							<dd class="tabular-nums">{formatRupiah(order.total)}</dd>
						</div>
						{#each order.money?.refunds ?? [] as r, i (i)}
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">
									{m.finance.refund.refunded} ·
									{r.via === 'gateway' ? m.finance.refund.viaGateway : r.cash_account} ·
									{formatDate(r.refund_date, locale.current)}
								</dt>
								<dd class="tabular-nums">-{formatRupiah(r.amount)}</dd>
							</div>
						{/each}
					</dl>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{mo.historyTitle}</Card.Title>
				</Card.Header>
				<Card.Content>
					<ol class="relative space-y-4 border-l pl-5">
						{#each history as h, i (h.created_at + i)}
							<li class="relative">
								<span
									class="absolute top-1.5 left-[-1.6rem] size-2.5 rounded-full ring-4 ring-card {i ===
									0
										? 'bg-primary'
										: 'bg-muted-foreground/40'}"
									aria-hidden="true"
								></span>
								<p class="text-sm font-medium">
									{#if h.from_status === h.to_status}
										{h.note.startsWith('needs refund')
											? mo.historyNote.refund
											: h.note.startsWith('tracking')
												? mo.historyNote.tracking
												: h.note.startsWith('refund account')
													? m.refunds.account
													: h.note.startsWith('refund done')
														? mo.actions.refund_done
														: h.note.startsWith('cancel requested')
															? mo.historyNote.cancelAsked
															: h.note.startsWith('cancel rejected')
																? mo.historyNote.cancelRejected
																: h.note.startsWith('courier booked')
																	? mo.historyNote.courierBooked
																	: h.note.startsWith('courier cancelled')
																		? mo.historyNote.courierCancelled
																		: h.note.startsWith('parcel returned')
																			? mo.historyNote.parcelReturned
																			: transferNote(h.note)
																				? transferNote(h.note)
																				: h.note.startsWith('paid')
																					? mo.paidEvent
																					: historyText(order, h.to_status)}
									{:else}
										{historyText(order, h.to_status)}
									{/if}
								</p>
								<p class="text-xs text-muted-foreground">
									{formatDateTime(h.created_at, locale.current)} · {mo.actor[h.actor]}
								</p>
								{#if noteText(h.note)}
									<p class="mt-1 text-sm wrap-break-word text-muted-foreground">
										{noteText(h.note)}
									</p>
								{/if}
							</li>
						{/each}
					</ol>
				</Card.Content>
			</Card.Root>
		</div>

		<div class="space-y-4">
			<Card.Root>
				<Card.Header>
					<Card.Title>{mo.buyerTitle}</Card.Title>
					<Card.Description>{order.customer_id ? mo.member : mo.guest}</Card.Description>
				</Card.Header>
				<Card.Content class="text-sm leading-relaxed">
					{#if order.customer_id && may('customer.view')}
						<p>
							<a
								href="/customers/{order.customer_id}"
								class="font-medium text-primary hover:underline"
							>
								{order.contact_name}
							</a>
						</p>
					{:else}
						<p class="font-medium">{order.contact_name}</p>
					{/if}
					<p><a href="mailto:{order.email}" class="break-all hover:underline">{order.email}</a></p>
					<p><a href="tel:{order.phone}" class="hover:underline">{order.phone}</a></p>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{order.is_pickup ? mo.pickupTitle : mo.deliveryTitle}</Card.Title>
				</Card.Header>
				<Card.Content class="space-y-3 text-sm">
					{#if order.is_pickup}
						{#if order.pickup}
							<div>
								<p class="font-medium">{order.pickup.name}</p>
								<p class="text-muted-foreground">{order.pickup.address}</p>
								{#if order.pickup.hours}<p class="text-muted-foreground">
										{order.pickup.hours}
									</p>{/if}
							</div>
						{/if}
					{:else}
						{#if order.address}
							<div>
								<p class="font-medium">
									{order.address.recipient_name}
									<span class="font-normal text-muted-foreground">· {order.address.phone}</span>
								</p>
								<p class="text-muted-foreground">
									{order.address.address_line}, {order.address.village}, {order.address.district},
									{order.address.city}, {order.address.province}
									{order.address.postal_code}
								</p>
								{#if order.address.note}
									<p class="mt-1 text-muted-foreground italic">{order.address.note}</p>
								{/if}
								{#if order.address.latitude != null && order.address.longitude != null}
									<button
										type="button"
										class="mt-1 inline-flex items-center gap-1 text-primary hover:underline"
										onclick={() => (mapOpen = true)}
									>
										<MapPinIcon class="size-3.5" aria-hidden="true" />
										{mo.openMap}
									</button>
								{/if}
							</div>
						{/if}
						<dl class="space-y-1.5 border-t pt-3">
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">{mo.courier}</dt>
								<dd class="text-right">{order.courier_name} · {order.service_name}</dd>
							</div>
							{#if order.shipping_etd}
								<div class="flex justify-between gap-4">
									<dt class="text-muted-foreground">{mo.etd}</dt>
									<dd>{mo.etdDays(order.shipping_etd)}</dd>
								</div>
							{/if}
							{#if order.courier_code !== 'store' || order.shipment?.tracking_no}
								<div class="flex items-center justify-between gap-4">
									<dt class="text-muted-foreground">{mo.trackingNo}</dt>
									<dd class="flex items-center gap-1">
										{#if order.shipment?.tracking_no}
											<span class="font-mono">{order.shipment.tracking_no}</span>
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label={mo.copy}
												onclick={() => copy(order.shipment!.tracking_no)}
											>
												<CopyIcon aria-hidden="true" />
											</Button>
										{:else}
											<span class="text-muted-foreground">{mo.noTracking}</span>
										{/if}
									</dd>
								</div>
							{/if}
						</dl>
						{#if order.courier}
							<CourierPanel
								{order}
								booking={order.courier}
								canRefresh={can(order, 'refresh_courier')}
								canCancel={can(order, 'cancel_courier')}
								onCancel={() => {
									courierMode = 'cancel';
									courierOpen = true;
								}}
								onCopy={copy}
								onDone={updated}
							/>
						{/if}
						{#if order.trip}<OrderTripPanel trip={order.trip} />{/if}
						{#if order.shipment && order.shipment.events.length > 0}
							<div class="border-t pt-3">
								<p class="font-medium">{mo.track.history}</p>
								<ol class="relative mt-3 ml-1 space-y-3 border-l pl-4">
									{#each order.shipment.events as e, i (e.status + e.at + e.location)}
										<li class="relative">
											<span
												class="absolute top-1.5 left-[-1.3rem] size-2.5 rounded-full ring-4 ring-card {i ===
												0
													? 'bg-primary'
													: 'bg-muted-foreground/40'}"
												aria-hidden="true"
											></span>
											<p class={i === 0 ? 'font-medium' : ''}>{mo.track.steps[e.status]}</p>
											<p class="text-xs text-muted-foreground">
												{formatDateTime(e.at, locale.current)}
											</p>
											{#if e.location || e.note}
												<p class="wrap-break-word text-muted-foreground">
													{[e.location, e.note].filter(Boolean).join(' · ')}
												</p>
											{/if}
										</li>
									{/each}
								</ol>
							</div>
						{/if}
						{#if order.courier_simulator_url}
							<div class="mt-3 border-t border-dashed pt-3">
								<p class="text-muted-foreground">{mo.courierSimulatorHelp}</p>
								<Button
									href={order.courier_simulator_url}
									target="_blank"
									rel="noopener"
									variant="outline"
									size="sm"
									class="mt-2"
								>
									<ExternalLinkIcon aria-hidden="true" />
									{mo.courierSimulator}
								</Button>
							</div>
						{/if}
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{mo.paymentTitle}</Card.Title>
				</Card.Header>
				<Card.Content>
					<dl class="space-y-1.5 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{m.common.status}</dt>
							<dd>
								{Number(order.cod_due) > 0
									? mo.codDue
									: order.payment
										? mo.payment[order.payment.status]
										: order.total === '0'
											? mo.paidByPromo
											: mo.notPaid}
							</dd>
						</div>
						{#if order.invoice}
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">{mo.invoiceNo}</dt>
								<dd class="font-mono">{order.invoice.number}</dd>
							</div>
						{/if}
						{#if order.payment?.method}
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">{mo.method}</dt>
								<dd class="text-right">
									{#if order.payment.transfer}
										{mo.transfer.method(order.payment.transfer.bank_name)}
										<span class="block font-mono text-xs text-muted-foreground">
											{order.payment.transfer.account_number}
										</span>
									{:else}
										{mo.methods[order.payment.method] ?? order.payment.method}
									{/if}
								</dd>
							</div>
						{/if}
						{#if order.payment?.transfer?.received_amount}
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">{mo.transfer.arrived}</dt>
								<dd class="tabular-nums">
									{formatRupiah(order.payment.transfer.received_amount)}
								</dd>
							</div>
						{/if}
						{#if order.paid_at}
							<div class="flex justify-between gap-4">
								<dt class="text-muted-foreground">{mo.paidAt}</dt>
								<dd>{formatDateTime(order.paid_at, locale.current)}</dd>
							</div>
						{/if}
					</dl>
				</Card.Content>
			</Card.Root>

			{#if order.bill}<BillCard bill={order.bill} cod={Number(order.cod_due) > 0} />{/if}

			{#if order.note || order.cancel_reason}
				<Card.Root>
					<Card.Content class="space-y-3 text-sm">
						{#if order.note}
							<div>
								<p class="font-medium">{mo.noteTitle}</p>
								<p class="whitespace-pre-line text-muted-foreground">{order.note}</p>
							</div>
						{/if}
						{#if order.cancel_reason}
							<div>
								<p class="font-medium">{mo.cancelReasonTitle}</p>
								<p class="text-muted-foreground">{order.cancel_reason}</p>
							</div>
						{/if}
					</Card.Content>
				</Card.Root>
			{/if}
		</div>
	</div>

	<AlertDialog.Root bind:open={confirmOpen}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{confirmText.title}</AlertDialog.Title>
				<AlertDialog.Description>{confirmText.text}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
				<AlertDialog.Action
					disabled={step.isPending}
					onclick={() => confirmStep && step.mutate(confirmStep)}
				>
					{step.isPending ? m.common.saving : mo.confirm}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>

	<AssignDriverDialog
		bind:open={assignOpen}
		{order}
		onDone={() => queryClient.invalidateQueries({ queryKey: ['orders'] })}
	/>
	<ShipmentStepDialog bind:open={trackOpen} {order} onDone={updated} />
	<TrackingDialog bind:open={shipOpen} {order} mode={trackingMode} onDone={updated} />
	<CourierDialog
		bind:open={courierOpen}
		{order}
		mode={courierMode}
		onDone={updated}
		onFail={() => orderQ.refetch()}
	/>
	<CancelOrderDialog bind:open={cancelOpen} {order} onDone={updated} />
	<CancelRequestDialog
		bind:open={answerOpen}
		{order}
		mode={answerMode}
		onDone={updated}
		onStale={() => orderQ.refetch()}
	/>
	{#if order.address?.latitude != null && order.address.longitude != null}
		<AddressMapDialog
			bind:open={mapOpen}
			address={order.address}
			latitude={order.address.latitude}
			longitude={order.address.longitude}
		/>
	{/if}
{/if}
