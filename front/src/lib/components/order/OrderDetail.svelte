<script lang="ts">
	import DiscountLabel from '#lib/components/promo/DiscountLabel.svelte';
	import { discountRows, fullShipping } from '#lib/promotions.js';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import {
		addMoney,
		codeMessage,
		type Bank,
		type BankAccount,
		type Order,
		type OrderItem,
		type PaymentOptions
	} from '@sa-ecommerce/api';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Clock from '@lucide/svelte/icons/clock';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import ImageIcon from '@lucide/svelte/icons/image';
	import FileText from '@lucide/svelte/icons/file-text';
	import Info from '@lucide/svelte/icons/info';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import Navigation from '@lucide/svelte/icons/navigation';
	import PackageCheck from '@lucide/svelte/icons/package-check';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import StarIcon from '@lucide/svelte/icons/star';
	import Store from '@lucide/svelte/icons/store';
	import Truck from '@lucide/svelte/icons/truck';
	import Wallet from '@lucide/svelte/icons/wallet';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import BillCard from './BillCard.svelte';
	import CancelDialog from './CancelDialog.svelte';
	import CopyButton from './CopyButton.svelte';
	import DriverCard from './DriverCard.svelte';
	import DriverMap from './DriverMap.svelte';
	import OrderStatusIcon from './OrderStatusIcon.svelte';
	import OrderSteps from './OrderSteps.svelte';
	import PaymentCode from './PaymentCode.svelte';
	import PaymentMethods from './PaymentMethods.svelte';
	import TransferCard from './TransferCard.svelte';
	import RefundCard from './RefundCard.svelte';
	import ParcelTracking from './ParcelTracking.svelte';
	import ReviewDialog from '#lib/components/review/ReviewDialog.svelte';
	import Stars from '#lib/components/review/Stars.svelte';
	import Countdown from '#lib/components/flash/Countdown.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah, formatShortDateTime } from '#lib/format.js';
	import { currentLocale, href, store, t } from '#lib/i18n/page.js';
	import { distanceText, minutesOf } from '#lib/driver.js';
	import { DriverWatch } from '#lib/driver-watch.svelte.js';
	import { watchOrder } from '#lib/order-events.js';
	import { deliveringAt, isClosed, orderJourney, paidWith } from '#lib/order.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		order: Order;
		/** Ways to pay, while the order waits for payment. */
		payment: PaymentOptions | null;
		/** The time on the server when the order was read. */
		serverTime: string;
		/** Opened without an account: only this browser can open it again. */
		guest: boolean;
		/** What a refund may go to, while it still can be chosen. */
		refundTo: { banks: Bank[]; accounts: BankAccount[] };
		/** The page's form result (pay, cancel or complete). */
		form:
			| {
					action?: string;
					code?: string;
					cancelled?: boolean;
					requested?: boolean;
					completed?: boolean;
					reviewed?: boolean;
					refundSaved?: boolean;
					proofSent?: boolean;
			  }
			| null
			| undefined;
		/** Where "back" goes; none on the guest page. */
		backHref?: string;
	}

	let { order, payment, serverTime, guest, refundTo, form, backHref }: Props = $props();

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());
	const pending = $derived(order.status === 'PENDING_PAYMENT');
	const closed = $derived(isClosed(order.status));
	/** Still to be paid to the driver at the door. */
	const owes = $derived(!closed && order.cod_due !== '0');
	const driver = $derived(order.status === 'SHIPPED' ? order.driver : null);
	/** The delivery address, as [lng, lat]. */
	const home = $derived.by((): [number, number] | null => {
		const a = order.address;
		return a?.latitude != null && a.longitude != null ? [a.longitude, a.latitude] : null;
	});
	const watch = new DriverWatch(() => home);
	const coming = $derived(!!driver?.heading);
	const brought = $derived(!!driver);
	$effect(() => {
		if (brought) return watch.follow(order.order_no);
	});
	const position = $derived(driver ? (watch.latest?.position ?? null) : null);
	/** What the shopper wants to know most while the driver is on the road. */
	const near = $derived.by(() => {
		if (!driver) return null;
		const md = m.driver;
		const metres = distanceText(watch.left.distance, locale);
		if (!coming) {
			const turn = watch.latest?.turn;
			if (!turn) return null;
			return {
				title: turn.before ? md.before(turn.before) : md.next,
				text: md.turn(turn.number, turn.total),
				note: watch.timed
					? md.driveLeft(metres, minutesOf(watch.left.duration))
					: position
						? md.seenAt(driver.name, formatShortDateTime(position.updated_at, locale))
						: md.noPosition
			};
		}
		switch (watch.stage) {
			case 'here':
				return { title: md.here(driver.name), text: md.hereText, note: '' };
			case 'soon':
				return {
					title: md.soon,
					text: md.soonText(driver.name),
					note: watch.latest?.way ? md.left(metres) : ''
				};
			case 'way':
				return {
					title: md.minutes(minutesOf(watch.left.duration)),
					text: md.comingText(driver.name),
					note: `${md.left(metres)} · ${md.estimate}`
				};
			default:
				return {
					title: md.coming,
					text: md.comingText(driver.name),
					note: position
						? md.seenAt(driver.name, formatShortDateTime(position.updated_at, locale))
						: md.noPosition
				};
		}
	});
	const journey = $derived(orderJourney(order));
	/** What already happened, newest first. */
	const past = $derived.by(() => {
		const steps = journey
			.filter((s) => s.state !== 'next')
			.map((s) => ({ status: s.status, at: s.at, delivering: false }))
			.toReversed();
		const at = deliveringAt(order);
		const shipped = steps.findIndex((s) => s.status === 'SHIPPED');
		if (at && shipped >= 0) steps.splice(shipped, 0, { status: 'SHIPPED', at, delivering: true });
		return steps;
	});
	/** The parcel's own box stands with the newest step of the way. */
	const parcelStep = $derived(past.find((s) => s.status === 'SHIPPED'));
	/** When a cancelled or expired order was closed. */
	const closedAt = $derived(closed ? (journey.at(-1)?.at ?? '') : '');
	/** The store is looking for the shopper's transfer: nothing to pay or count down. */
	const checking = $derived(pending && order.payment?.transfer?.status === 'submitted');
	const headline = $derived(
		(checking && m.transfer.reviewTitle) ||
			(order.is_pickup && m.pickupHeadline[order.status as keyof typeof m.pickupHeadline]) ||
			m.headline[order.status]
	);
	const failed = $derived(
		form?.code && !['review', 'refundAccount', 'cancel'].includes(form.action ?? '')
			? codeMessage(form.code, locale)
			: ''
	);
	const method = $derived(order.payment?.status === 'paid' ? paidWith(order.payment, m) : '');
	const courier = $derived(
		order.courier_code === 'store'
			? order.courier_name
			: `${order.courier_name} ${order.service_name}`.trim()
	);

	/** Where the parcel has been, newest first. */
	const shipmentEvents = $derived(order.shipment?.events ?? []);
	/** Only once it arrived: a parcel on its way cannot have been received. */
	const canReceive = $derived(order.status === 'DELIVERED');
	/** A pick-up order is prepared and collected, not packed and delivered. */
	function eventText({ status, delivering }: (typeof past)[number]) {
		if (delivering) {
			return {
				title: m.delivering.title,
				text: driver ? m.driver.comingText(driver.name) : m.delivering.text
			};
		}
		if (order.is_pickup && (status === 'PROCESSING' || status === 'DELIVERED')) {
			return m.pickupEvents[status];
		}
		return m.events[status];
	}
	// The worker completes a delivered order three days later (server RFC 0004 §4).
	const autoCompleteOn = $derived(
		order.delivered_at
			? formatDateTime(
					new Date(new Date(order.delivered_at).getTime() + 3 * 86_400_000).toISOString(),
					locale
				)
			: ''
	);
	const statusText = $derived.by(() => {
		switch (order.status) {
			case 'PROCESSING':
				return order.is_pickup
					? m.preparingPickup
					: order.shipping_etd
						? m.etdText(order.shipping_etd)
						: courier;
			case 'SHIPPED':
				return shipmentEvents[0]
					? m.shippedAt(m.shipmentSteps[shipmentEvents[0].status])
					: m.shippedText;
			case 'DELIVERED':
				return order.is_pickup ? m.pickedUpText : m.deliveredText(autoCompleteOn);
			case 'COMPLETED':
				return m.completedText;
			default:
				return order.is_pickup
					? `${m.pickupText} ${m.pickupReady}`
					: order.shipping_etd
						? m.etdText(order.shipping_etd)
						: courier;
		}
	});

	/** The item whose review is being written. */
	let reviewing = $state<OrderItem | null>(null);

	let confirmReceive = $state(false);
	let receiving = $state(false);

	let paying = $state(false);
	let refreshing = $state(false);
	const startPaying: SubmitFunction = () => {
		paying = true;
		return async ({ result, update }) => {
			// The payment page is on another site: leave with a full load.
			if (result.type === 'redirect') {
				window.location.assign(result.location);
				return;
			}
			await update({ reset: false });
			paying = false;
			if (result.type === 'success') changing = false;
		};
	};
	let confirmCancel = $state(false);
	/** Paid but not sent: cancelled at once, or by asking once it is being packed. */
	const canCancel = $derived(
		order.status === 'PAID' ||
			order.status === 'CONFIRMED' ||
			(order.status === 'PROCESSING' && !order.cancel_request)
	);

	const reload = () => invalidate('app:order');
	async function refresh() {
		refreshing = true;
		await reload();
		refreshing = false;
	}

	/** The attempt that can still be paid. */
	const open = $derived(
		pending &&
			order.payment?.status === 'pending' &&
			(order.payment.code || order.payment.redirect_url || order.payment.transfer)
			? order.payment
			: null
	);
	const methods = $derived(payment?.methods ?? []);
	let changing = $state(false);
	let picked = $state('');
	/** The shopper picks how to pay: nothing chosen yet, or another way wanted. */
	const choosing = $derived(!checking && methods.length > 0 && (!open?.method || changing));
	/** The bill without the unique code of a transfer chosen before. */
	const bill = $derived(addMoney(order.bill?.total ?? order.total, order.unique_code));
	const choice = $derived(picked || open?.method || methods[0]?.code || '');

	// Payment, packing, shipping and the store's answers all happen elsewhere:
	// the server says when to look again.
	const orderNo = $derived(order.order_no);
	const live = $derived(
		(order.status !== 'COMPLETED' && order.status !== 'CANCELLED') ||
			(!!order.refund && order.refund.status !== 'done')
	);
	$effect(() => {
		if (live) return watchOrder(orderNo, reload);
	});

	const addressText = $derived.by(() => {
		const a = order.address;
		if (!a) return '';
		return [a.address_line, a.village, a.district, a.city, a.province, a.postal_code]
			.filter(Boolean)
			.join(', ');
	});
</script>

{#if form?.cancelled}
	<p role="status" class="sr-only">{m.cancelled}</p>
{/if}
{#if form?.requested}
	<p role="status" class="sr-only">{m.requested}</p>
{/if}
{#if form?.refundSaved}
	<p role="status" class="sr-only">{m.refund.saved}</p>
{/if}
{#if form?.proofSent}
	<p role="status" class="sr-only">{m.transfer.sent}</p>
{/if}
{#if form?.reviewed}
	<p role="status" class="sr-only">{t().reviews.saved}</p>
{/if}
{#if form?.completed}
	<p role="status" class="sr-only">{m.receivedDone}</p>
{/if}

<div class="space-y-4">
	{#if backHref}
		<a
			href={backHref}
			class="-ml-2 inline-flex h-10 items-center gap-2 rounded-md px-2 text-sm font-medium text-muted-foreground hover:text-primary"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />{m.backToOrders}
		</a>
	{/if}

	<!-- Where the order stands and what to do now -->
	<section
		class={cn(
			'rounded-2xl p-5 sm:p-7',
			pending ? 'bg-orange-50' : closed ? 'bg-muted' : 'bg-secondary'
		)}
		aria-labelledby="order-headline"
	>
		<div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
			<div class="min-w-0 flex-1 basis-72" aria-live="polite">
				<h1
					id="order-headline"
					class="text-title font-semibold wrap-break-word tabular-nums {near &&
					watch.stage === 'here'
						? 'text-green-700'
						: ''}"
				>
					{near?.title ?? headline}
				</h1>
				<div class="mt-2 max-w-prose space-y-1 text-base">
					{#if near}
						<p>{near.text}</p>
						<!-- Runs down all the time: not for a screen reader to read out. -->
						<p class="text-note text-muted-foreground tabular-nums empty:hidden" aria-live="off">
							{near.note}
						</p>
					{:else if driver && order.shipment?.events[0]?.status !== 'delivery_failed'}
						<p>{m.driver.otherStops}</p>
					{:else if checking}
						<p>{m.transfer.reviewText}</p>
					{:else if pending}
						<p class="font-semibold text-promo">
							{m.payBefore(formatDateTime(order.expires_at, locale))}
						</p>
						{#if order.bill}
							<p class="tabular-nums">
								{m.bill.payOnce(
									formatRupiah(order.bill.total),
									[order, ...order.bill.orders].map((o) => o.order_no).join(', ')
								)}
							</p>
						{/if}
						{#if !choosing && !open?.code && !open?.transfer}
							<p class="text-muted-foreground">{m.waiting}</p>
						{:else if choosing && order.payment?.status === 'failed'}
							<p class="text-muted-foreground">{m.payFailed}</p>
						{/if}
					{:else if closed}
						<p>{order.status === 'EXPIRED' ? m.expiredText : m.cancelledText}</p>

						{#if closedAt}
							<p class="text-muted-foreground">{m.closedOn(formatDateTime(closedAt, locale))}</p>
						{/if}
					{:else}
						{#if order.status === 'PAID'}<p>{m.paidText}</p>{/if}
						<p>{statusText}</p>
					{/if}
				</div>
			</div>
			{#if pending && !checking}
				<Countdown
					target={order.expires_at}
					{serverTime}
					label={m.timeLeft}
					boxClass="bg-promo text-white"
					onend={reload}
				/>
			{/if}
		</div>

		{#if !closed}
			<OrderSteps {order} class="mt-6" />
		{/if}

		{#if owes || driver}
			<div class={cn('mt-6 grid gap-4', owes && driver && 'md:grid-cols-2')}>
				{#if driver}<DriverCard {driver} orderNo={order.order_no} />{/if}
				{#if owes}
					<div class="flex items-start gap-4 rounded-xl bg-card p-4 text-note">
						<span
							class="grid size-12 shrink-0 place-items-center rounded-xl bg-promo/10 text-promo"
							aria-hidden="true"
						>
							<Wallet class="size-5" />
						</span>
						<div class="min-w-0">
							<p class="text-muted-foreground">{m.cod.due}</p>
							<p class="text-base font-semibold tabular-nums">{formatRupiah(order.cod_due)}</p>
							<p class="mt-1 text-muted-foreground">{m.cod.how}</p>
						</div>
					</div>
				{/if}
			</div>
		{/if}

		{#if failed}
			<p role="alert" class="mt-5 rounded-lg bg-card p-3 text-sm text-destructive">{failed}</p>
		{/if}

		{#if pending}
			<div class="mt-5 space-y-4">
				{#if choosing}
					<form method="post" action="?/pay" class="space-y-3" {@attach enhance(startPaying)}>
						<h2 id="sec-method" class="text-sm font-semibold">{m.chooseMethod}</h2>
						<PaymentMethods
							{methods}
							total={bill}
							bind:value={() => choice, (v) => (picked = v)}
							labelledby="sec-method"
						/>
						<div class="flex flex-col gap-2 sm:flex-row">
							<Button type="submit" class="sm:w-56" disabled={paying}>
								{@render payLabel(m.pay)}
							</Button>
							{#if changing}
								<Button
									type="button"
									variant="ghost"
									disabled={paying}
									onclick={() => (changing = false)}
								>
									{m.keepMethod}
								</Button>
							{/if}
						</div>
					</form>
				{:else if open?.code}
					<PaymentCode {order} simulatorUrl={payment?.simulator_url ?? ''} />
				{:else if open?.transfer}
					<TransferCard payment={open} transfer={open.transfer} />
				{/if}

				<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
					{#if !choosing && !open?.code && !open?.transfer}
						<form method="post" action="?/pay" {@attach enhance(startPaying)}>
							<Button type="submit" class="w-full sm:w-56" disabled={paying}>
								{@render payLabel(m.pay)}
							</Button>
						</form>
					{/if}
					{#if open && !choosing && !checking}
						{#if !open.transfer}<Button
								type="button"
								variant="outline"
								class="bg-card"
								onclick={refresh}
								disabled={refreshing}
							>
								<RefreshCw class={refreshing ? 'animate-spin' : ''} aria-hidden="true" />{m.refresh}
							</Button>{/if}
						{#if methods.length > 0}
							<Button
								type="button"
								variant="outline"
								class="bg-card"
								onclick={() => {
									picked = '';
									changing = true;
								}}
							>
								<ArrowLeftRight aria-hidden="true" />{m.changeMethod}
							</Button>
						{/if}
					{/if}
					<!-- Without JavaScript the form cancels at once. -->
					{#if !checking}<form
							method="post"
							action="?/cancel"
							class="sm:ml-auto"
							onsubmit={(e) => {
								e.preventDefault();
								confirmCancel = true;
							}}
						>
							<Button type="submit" variant="ghost" class="w-full text-muted-foreground">
								{m.cancel}
							</Button>
						</form>{/if}
				</div>
			</div>
		{:else if !closed}
			{#if order.cancel_request?.status === 'pending'}
				<div class="mt-5 flex items-start gap-3 rounded-lg bg-card p-4 text-sm">
					<Clock class="mt-0.5 size-5 shrink-0 text-promo" aria-hidden="true" />
					<div class="min-w-0">
						<p class="font-semibold">{m.requestPending}</p>
						<p class="mt-0.5 text-muted-foreground">{m.requestPendingText}</p>
						<p class="mt-1 wrap-break-word text-muted-foreground">
							{m.requestReason}: {order.cancel_request.reason}
						</p>
					</div>
				</div>
			{:else if order.cancel_request?.status === 'rejected' && order.status !== 'COMPLETED'}
				<div class="mt-5 flex items-start gap-3 rounded-lg bg-card p-4 text-sm">
					<Info class="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
					<div class="min-w-0">
						<p class="font-semibold">{m.requestRejected}</p>
						<p class="mt-0.5 wrap-break-word text-muted-foreground">
							{m.requestAnswer}: {order.cancel_request.answer}
						</p>
					</div>
				</div>
			{/if}
			{#if canReceive}
				<!-- Without JavaScript the form completes at once. -->
				<form
					method="post"
					action="?/complete"
					class="mt-5"
					onsubmit={(e) => {
						e.preventDefault();
						confirmReceive = true;
					}}
				>
					<Button type="submit" class="w-full sm:w-auto sm:min-w-56">
						<PackageCheck aria-hidden="true" />{m.received}
					</Button>
				</form>
			{:else if canCancel}
				<Button
					type="button"
					variant="outline"
					class="mt-5 w-full bg-card sm:w-auto"
					onclick={() => (confirmCancel = true)}
				>
					{order.status === 'PROCESSING' ? m.ask : m.cancel}
				</Button>
			{/if}
		{/if}
	</section>

	<div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
		<div class="min-w-0 space-y-4">
			{#if order.refund}
				<RefundCard {order} refund={order.refund} {...refundTo} {guest} />
			{/if}

			<!-- What happened so far -->
			<section class="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="sec-journey">
				<h2 id="sec-journey" class="text-lg font-semibold">{m.historyTitle}</h2>
				<ol class="mt-4">
					{#each past as step, i (step.status + step.delivering)}
						<li class="relative flex gap-4 pb-5 last:pb-0">
							{#if i < past.length - 1}
								<span class="absolute top-10 bottom-0 left-5 w-px bg-border" aria-hidden="true"
								></span>
							{/if}
							<span
								class={cn(
									'grid size-10 shrink-0 place-items-center rounded-xl',
									i > 0 || closed
										? 'bg-muted text-muted-foreground'
										: pending
											? 'bg-promo/10 text-promo'
											: 'bg-secondary text-primary'
								)}
								aria-hidden="true"
							>
								{#if step.delivering}
									<Navigation class="size-5" />
								{:else}
									<OrderStatusIcon status={step.status} pickup={order.is_pickup} class="size-5" />
								{/if}
							</span>
							<div class="min-w-0 flex-1 text-sm">
								<div class="flex flex-wrap items-baseline justify-between gap-x-4">
									<p class={i === 0 ? 'font-semibold' : ''}>{eventText(step).title}</p>
									{#if step.at}
										<time datetime={step.at} class="text-muted-foreground tabular-nums">
											{formatShortDateTime(step.at, locale)}
										</time>
									{/if}
								</div>
								<p class="text-muted-foreground">{eventText(step).text}</p>
								{#if step === parcelStep && shipmentEvents.length > 0}
									<ParcelTracking
										{order}
										{courier}
										told={step.delivering}
										map={position ? driverMap : undefined}
									/>
								{/if}
							</div>
						</li>
					{/each}
				</ol>
			</section>

			<!-- What was bought -->
			<section
				id="items"
				class="scroll-mt-24 rounded-2xl border bg-card p-5 sm:p-6"
				aria-labelledby="sec-items"
			>
				<h2 id="sec-items" class="text-lg font-semibold">
					{m.items}
					<span class="font-normal text-muted-foreground">({order.items.length})</span>
				</h2>
				<ul class="mt-4 space-y-4">
					{#each order.items as item (item.variant_id)}
						{@render line(item)}
					{/each}
				</ul>
				{#if order.note}
					<div class="mt-5 border-t pt-4 text-sm">
						<h3 class="font-semibold">{m.note}</h3>
						<p class="mt-1 wrap-break-word whitespace-pre-line text-muted-foreground">
							{order.note}
						</p>
					</div>
				{/if}
			</section>
		</div>

		<div class="min-w-0 space-y-4">
			{#if order.bill}<BillCard bill={order.bill} {guest} />{/if}
			<!-- What it cost -->
			<section class="rounded-2xl border bg-card p-5" aria-labelledby="sec-summary">
				<h2 id="sec-summary" class="text-lg font-semibold">{m.summaryTitle}</h2>
				<dl class="mt-4 space-y-2.5 text-sm">
					{@render cost(m.orderNo, order.order_no)}
					{#if order.invoice}{@render cost(m.invoice.number, order.invoice.number)}{/if}
					{@render cost(
						m.paymentMethod,
						owes
							? m.cod.name
							: method || (order.total === '0' ? t().vouchers.paidByPromo : m.notPaid)
					)}
				</dl>
				<dl class="mt-4 space-y-2.5 border-t border-dashed pt-4 text-sm">
					{@render cost(m.itemSubtotal, formatRupiah(order.subtotal))}
					{@render cost(
						m.shippingFee,
						fullShipping(order) === '0' ? t().checkout.free : formatRupiah(fullShipping(order))
					)}
					{#each discountRows(order, m, currentLocale()) as d, i (i)}
						{@render cost(d.label, `-${formatRupiah(d.amount)}`, d.detail)}
					{/each}
				</dl>
				<dl class="mt-4 flex items-baseline justify-between gap-4 border-t pt-4">
					<dt class="font-semibold">{m.grandTotal}</dt>
					<dd class="font-heading text-xl font-semibold tabular-nums">
						{formatRupiah(order.total)}
					</dd>
				</dl>
				{#if order.invoice}
					<Button
						href={href(`/orders/${order.order_no}/invoice`)}
						variant="outline"
						class="mt-4 w-full"
					>
						<FileText aria-hidden="true" />{m.invoice.view}
					</Button>
				{/if}
			</section>

			<!-- Where it goes, how, and who ordered -->
			<section class="rounded-2xl border bg-card p-5 text-sm" aria-labelledby="sec-where">
				<h2 id="sec-where" class="text-lg font-semibold">
					{order.is_pickup ? m.pickupTitle : m.addressTitle}
				</h2>
				{#if order.address}
					<p class="mt-3 font-semibold">{order.address.recipient_name}</p>
					<p class="text-muted-foreground tabular-nums">{order.address.phone}</p>
					<p class="mt-1 text-muted-foreground">{addressText}</p>
					{#if order.address.note}
						<p class="mt-1 text-muted-foreground">{m.note}: {order.address.note}</p>
					{/if}
				{:else if order.pickup}
					<p class="mt-3 font-semibold">{order.pickup.name}</p>
					<p class="mt-1 text-muted-foreground">{order.pickup.address}</p>
					{#if order.pickup.hours}
						<p class="mt-2 flex items-start gap-2">
							<Clock class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
							<span>
								<span class="sr-only">{t().checkout.pickupHours}: </span>{order.pickup.hours}
							</span>
						</p>
					{/if}
					<p class="mt-2 text-muted-foreground">{order.pickup.instructions || m.pickupText}</p>
				{:else}
					<p class="mt-3 flex items-start gap-2">
						<Store class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
						{m.pickupText}
					</p>
				{/if}

				{#if !order.is_pickup}
					<div class="mt-4 border-t pt-4">
						<p class="flex items-center gap-2 font-semibold">
							<Truck class="size-4 shrink-0 text-primary" aria-hidden="true" />{courier}
						</p>
						{#if order.branch}
							<p class="mt-1 text-muted-foreground">
								{t().checkout.shipsFrom(order.branch.place || order.branch.name)}
							</p>
						{/if}
						{#if order.shipment?.tracking_no}
							<p class="mt-2 text-muted-foreground">{m.trackingNo}</p>
							<div class="mt-0.5 flex flex-wrap items-center justify-between gap-2">
								<p class="font-mono font-semibold break-all">{order.shipment.tracking_no}</p>
								<CopyButton value={order.shipment.tracking_no} label={m.copy} />
							</div>
						{:else if order.shipment || order.courier_code === 'store'}
							<p class="mt-1 text-muted-foreground">{m.storeCourierNoTracking}</p>
						{:else if !closed && order.status !== 'COMPLETED'}
							<p class="mt-1 text-muted-foreground">{m.trackingSoon}</p>
						{/if}
					</div>
				{/if}

				<div class="mt-4 border-t pt-4">
					<h3 class="font-semibold">{m.contactTitle}</h3>
					<p class="mt-1">{order.contact_name}</p>
					<p class="break-all text-muted-foreground">{order.email}</p>
					<p class="text-muted-foreground tabular-nums">{order.phone}</p>
				</div>
			</section>

			{#if guest}
				<p class="flex items-start gap-2 px-1 text-sm text-muted-foreground">
					<Info class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.keepLink}
				</p>
			{/if}
		</div>
	</div>
</div>

{#if driver}<!-- Room for the bar at the foot of a phone. -->
	<div class="h-20 lg:hidden"></div>{/if}

{#snippet driverMap()}
	{#if driver && position}
		<div class="space-y-3">
			{#if near}
				<div>
					<p class="text-base font-semibold tabular-nums">{near.title}</p>
					<p class="text-note text-muted-foreground tabular-nums empty:hidden">{near.note}</p>
				</div>
			{/if}
			<DriverMap
				{position}
				vehicle={driver.vehicle}
				{home}
				line={watch.latest?.way?.line ?? []}
				passed={watch.latest?.passed ?? []}
				store={watch.latest?.store ?? null}
				waiting={!coming}
				number={watch.latest?.turn?.number}
				stops={watch.latest?.stops ?? []}
			/>
		</div>
	{/if}
{/snippet}

{#snippet payLabel(text: string)}
	{#if paying}
		<LoaderCircle class="animate-spin" aria-hidden="true" />{m.paying}
	{:else}
		<CreditCard aria-hidden="true" />{text}
	{/if}
{/snippet}

{#snippet cost(label: string, value: string, detail = '')}
	<div class="flex items-baseline justify-between gap-4">
		<dt class="min-w-0 text-muted-foreground"><DiscountLabel {label} {detail} /></dt>
		<dd class="text-right font-medium tabular-nums">{value}</dd>
	</div>
{/snippet}

{#snippet line(item: OrderItem)}
	<li>
		<div class="flex items-center gap-4">
			<a
				href={href(`/orders/${order.order_no}/items/${item.variant_id}`)}
				class="block size-16 shrink-0 overflow-hidden rounded-lg bg-muted"
				tabindex="-1"
				aria-hidden="true"
			>
				{#if item.image_url}
					<img src={item.image_url} alt="" loading="lazy" class="size-full object-cover" />
				{:else}
					<span class="grid size-full place-items-center">
						<ImageIcon class="size-5 text-muted-foreground/50" />
					</span>
				{/if}
			</a>
			<div class="min-w-0 flex-1 text-sm">
				<a
					href={href(`/orders/${order.order_no}/items/${item.variant_id}`)}
					class="line-clamp-2 font-semibold hover:text-primary hover:underline"
				>
					{item.product_name}
				</a>
				{#if item.variant_label}
					<p class="text-muted-foreground">{item.variant_label}</p>
				{/if}
				<div class="flex flex-wrap items-baseline justify-between gap-x-4 tabular-nums">
					<p class="text-muted-foreground">
						{m.qtyTimes(item.quantity, formatRupiah(item.price))}
					</p>
					<p class="font-semibold">{formatRupiah(item.line_total)}</p>
				</div>
			</div>
		</div>
		{#if item.review}
			<div class="mt-3 rounded-xl bg-muted/60 p-4 text-sm">
				<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
					<p class="flex items-center gap-2">
						<span class="font-semibold">{t().reviews.yours}</span>
						<Stars value={item.review.rating} />
					</p>
					{#if order.can_review}
						<button
							type="button"
							class="-my-2 inline-flex h-11 cursor-pointer items-center gap-1.5 font-medium text-primary hover:underline sm:h-9"
							aria-label="{t().reviews.edit}: {item.product_name}"
							onclick={() => (reviewing = item)}
						>
							<PencilIcon class="size-3.5" aria-hidden="true" />{t().reviews.edit}
						</button>
					{/if}
				</div>
				{#if item.review.comment}
					<p class="mt-1 leading-relaxed wrap-anywhere whitespace-pre-line">
						{item.review.comment}
					</p>
				{/if}
				{#if item.review.reply}
					<div class="mt-3 border-l-2 border-primary/30 pl-3">
						<p class="font-semibold">{t().reviews.replyFrom(store().name)}</p>
						<p class="mt-0.5 wrap-anywhere whitespace-pre-line">{item.review.reply}</p>
					</div>
				{/if}
				{#if item.review.is_hidden}
					<p class="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
						<Info class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{t().reviews.hidden}
					</p>
				{/if}
			</div>
		{:else if order.can_review}
			<Button
				type="button"
				variant="outline"
				class="mt-3 w-full sm:ml-20 sm:w-auto"
				aria-label="{t().reviews.write}: {item.product_name}"
				onclick={() => (reviewing = item)}
			>
				<StarIcon class="fill-amber-500 text-amber-500" aria-hidden="true" />{t().reviews.write}
			</Button>
		{/if}
	</li>
{/snippet}

<ReviewDialog bind:item={reviewing} />
<CancelDialog bind:open={confirmCancel} {order} {...refundTo} {guest} />

<AlertDialog.Root
	bind:open={
		() => confirmReceive,
		(open) => {
			if (!receiving) confirmReceive = open;
		}
	}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.receivedTitle}</AlertDialog.Title>
			<AlertDialog.Description>{m.receivedText}</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			method="post"
			action="?/complete"
			{@attach enhance(() => {
				receiving = true;
				return async ({ update }) => {
					await update();
					receiving = false;
					confirmReceive = false;
				};
			})}
		>
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={receiving}>{m.notYet}</AlertDialog.Cancel>
				<Button type="submit" disabled={receiving}>
					{#if receiving}<LoaderCircle class="animate-spin" aria-hidden="true" />{m.receiving}
					{:else}{m.received}{/if}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>
