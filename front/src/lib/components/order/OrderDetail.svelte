<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { codeMessage, type Order, type OrderItem, type PaymentOptions } from '@sa-ecommerce/api';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
	import Clock from '@lucide/svelte/icons/clock';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import ImageIcon from '@lucide/svelte/icons/image';
	import FileText from '@lucide/svelte/icons/file-text';
	import House from '@lucide/svelte/icons/house';
	import Info from '@lucide/svelte/icons/info';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import PackageIcon from '@lucide/svelte/icons/package';
	import PackageCheck from '@lucide/svelte/icons/package-check';
	import ReceiptText from '@lucide/svelte/icons/receipt-text';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Store from '@lucide/svelte/icons/store';
	import Truck from '@lucide/svelte/icons/truck';
	import Wallet from '@lucide/svelte/icons/wallet';
	import X from '@lucide/svelte/icons/x';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import CancelDialog from './CancelDialog.svelte';
	import CopyButton from './CopyButton.svelte';
	import PaymentCode from './PaymentCode.svelte';
	import PaymentMethods from './PaymentMethods.svelte';
	import Countdown from '#lib/components/flash/Countdown.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah, formatShortDateTime } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import { watchOrder } from '#lib/order-events.js';
	import { isClosed, orderJourney } from '#lib/order.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		order: Order;
		/** Ways to pay, while the order waits for payment. */
		payment: PaymentOptions | null;
		/** The time on the server when the order was read. */
		serverTime: string;
		/** Opened without an account: only this browser can open it again. */
		guest: boolean;
		/** The page's form result (pay, cancel or complete). */
		form:
			| { code?: string; cancelled?: boolean; requested?: boolean; completed?: boolean }
			| null
			| undefined;
		/** Where "back" goes; none on the guest page. */
		backHref?: string;
	}

	let { order, payment, serverTime, guest, form, backHref }: Props = $props();

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());
	const pending = $derived(order.status === 'PENDING_PAYMENT');
	const closed = $derived(isClosed(order.status));
	const journey = $derived(orderJourney(order));
	/** What already happened, newest first. */
	const past = $derived(journey.filter((s) => s.state !== 'next').toReversed());
	/** When a cancelled or expired order was closed. */
	const closedAt = $derived(closed ? (journey.at(-1)?.at ?? '') : '');
	const headline = $derived(
		(order.is_pickup && m.pickupHeadline[order.status as keyof typeof m.pickupHeadline]) ||
			m.headline[order.status]
	);
	const failed = $derived(form?.code ? codeMessage(form.code, locale) : '');
	const method = $derived(
		order.payment?.status === 'paid' && order.payment.method
			? (m.methods[order.payment.method] ?? order.payment.method)
			: ''
	);
	const courier = $derived(
		order.courier_code === 'store'
			? order.courier_name
			: `${order.courier_name} ${order.service_name}`.trim()
	);

	const canReceive = $derived(order.status === 'SHIPPED' || order.status === 'DELIVERED');
	/** A pick-up order is prepared and collected, not packed and delivered. */
	function eventText(status: Order['status']) {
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
				return m.shippedText;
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
		order.status === 'PAID' || (order.status === 'PROCESSING' && !order.cancel_request)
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
			(order.payment.code || order.payment.redirect_url)
			? order.payment
			: null
	);
	const methods = $derived(payment?.methods ?? []);
	let changing = $state(false);
	let picked = $state('');
	/** The shopper picks how to pay: nothing chosen yet, or another way wanted. */
	const choosing = $derived(methods.length > 0 && (!open?.method || changing));
	const choice = $derived(picked || open?.method || methods[0]?.code || '');

	// Payment, packing, shipping and the store's answers all happen elsewhere:
	// the server says when to look again.
	const orderNo = $derived(order.order_no);
	const live = $derived(order.status !== 'COMPLETED' && order.status !== 'CANCELLED');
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
				<h1 id="order-headline" class="text-2xl leading-tight font-semibold sm:text-3xl">
					{headline}
				</h1>
				<div class="mt-2 max-w-prose space-y-1 text-sm sm:text-base">
					{#if pending}
						<p class="font-semibold text-promo">
							{m.payBefore(formatDateTime(order.expires_at, locale))}
						</p>
						{#if !choosing && !open?.code}
							<p class="text-muted-foreground">{m.waiting}</p>
						{:else if choosing && order.payment?.status === 'failed'}
							<p class="text-muted-foreground">{m.payFailed}</p>
						{/if}
					{:else if closed}
						<p>{order.status === 'EXPIRED' ? m.expiredText : m.cancelledText}</p>
						{#if order.status === 'CANCELLED' && order.paid_at}<p>{m.refundText}</p>{/if}
						{#if closedAt}
							<p class="text-muted-foreground">{m.closedOn(formatDateTime(closedAt, locale))}</p>
						{/if}
					{:else}
						{#if order.status === 'PAID'}<p>{m.paidText}</p>{/if}
						<p>{statusText}</p>
					{/if}
				</div>
			</div>
			{#if pending}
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
			<ol class="mt-6 flex" aria-label={m.progress}>
				{#each journey as step, i (step.status)}
					<li
						class="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
						aria-current={step.state === 'current' ? 'step' : undefined}
					>
						{#if i > 0}
							<span
								class={cn(
									'absolute top-5 right-1/2 h-0.5 w-full -translate-y-1/2 sm:top-6',
									step.state === 'next' ? 'bg-foreground/15' : pending ? 'bg-promo' : 'bg-primary'
								)}
								aria-hidden="true"
							></span>
						{/if}
						<span
							class={cn(
								'relative z-10 grid size-10 place-items-center rounded-xl sm:size-12 sm:rounded-2xl',
								step.state === 'next'
									? 'bg-card text-muted-foreground'
									: pending
										? 'bg-promo text-white'
										: 'bg-primary text-primary-foreground',
								step.state === 'current' &&
									(pending ? 'ring-4 ring-promo/25' : 'ring-4 ring-primary/25')
							)}
							aria-hidden="true"
						>
							{@render statusIcon(step.status, 'size-5 sm:size-6')}
						</span>
						<span
							class={cn(
								'text-xs leading-tight sm:text-sm',
								step.state === 'current' && 'font-semibold',
								step.state === 'next' && 'text-muted-foreground'
							)}
						>
							{order.is_pickup && (step.status === 'PROCESSING' || step.status === 'DELIVERED')
								? m.pickupSteps[step.status]
								: m.steps[step.status as keyof typeof m.steps]}
							<span class="sr-only">({step.state === 'next' ? m.stepNext : m.stepDone})</span>
						</span>
					</li>
				{/each}
			</ol>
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
				{/if}

				<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
					{#if !choosing && !open?.code}
						<form method="post" action="?/pay" {@attach enhance(startPaying)}>
							<Button type="submit" class="w-full sm:w-56" disabled={paying}>
								{@render payLabel(m.pay)}
							</Button>
						</form>
					{/if}
					{#if open && !choosing}
						<Button
							type="button"
							variant="outline"
							class="bg-card"
							onclick={refresh}
							disabled={refreshing}
						>
							<RefreshCw class={refreshing ? 'animate-spin' : ''} aria-hidden="true" />{m.refresh}
						</Button>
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
					<form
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
					</form>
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
			<!-- What happened so far -->
			<section class="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="sec-journey">
				<h2 id="sec-journey" class="text-lg font-semibold">{m.historyTitle}</h2>
				<ol class="mt-4">
					{#each past as step, i (step.status)}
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
								{@render statusIcon(step.status, 'size-5')}
							</span>
							<div class="min-w-0 flex-1 text-sm">
								<div class="flex flex-wrap items-baseline justify-between gap-x-4">
									<p class={i === 0 ? 'font-semibold' : ''}>{eventText(step.status).title}</p>
									{#if step.at}
										<time datetime={step.at} class="text-muted-foreground tabular-nums">
											{formatShortDateTime(step.at, locale)}
										</time>
									{/if}
								</div>
								<p class="text-muted-foreground">{eventText(step.status).text}</p>
							</div>
						</li>
					{/each}
				</ol>
			</section>

			<!-- What was bought -->
			<section class="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="sec-items">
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
			<!-- What it cost -->
			<section class="rounded-2xl border bg-card p-5" aria-labelledby="sec-summary">
				<h2 id="sec-summary" class="text-lg font-semibold">{m.summaryTitle}</h2>
				<dl class="mt-4 space-y-2.5 text-sm">
					{@render cost(m.orderNo, order.order_no)}
					{#if order.invoice}{@render cost(m.invoice.number, order.invoice.number)}{/if}
					{@render cost(m.paymentMethod, method || m.notPaid)}
				</dl>
				<dl class="mt-4 space-y-2.5 border-t border-dashed pt-4 text-sm">
					{@render cost(m.itemSubtotal, formatRupiah(order.subtotal))}
					{@render cost(
						m.shippingFee,
						order.shipping_cost === '0' ? t().checkout.free : formatRupiah(order.shipping_cost)
					)}
					{#if order.discount !== '0'}
						{@render cost(m.discount, `-${formatRupiah(order.discount)}`)}
					{/if}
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
						{#if order.shipment?.tracking_no}
							<p class="mt-2 text-muted-foreground">{m.trackingNo}</p>
							<div class="mt-0.5 flex flex-wrap items-center justify-between gap-2">
								<p class="font-mono font-semibold break-all">{order.shipment.tracking_no}</p>
								<CopyButton value={order.shipment.tracking_no} label={m.copy} />
							</div>
						{:else if order.shipment}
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

{#snippet statusIcon(status: Order['status'], size: string)}
	{#if status === 'PENDING_PAYMENT'}<ReceiptText class={size} />
	{:else if status === 'PAID'}<Wallet class={size} />
	{:else if status === 'PROCESSING'}<PackageIcon class={size} />
	{:else if status === 'SHIPPED'}<Truck class={size} />
	{:else if status === 'DELIVERED'}
		{#if order.is_pickup}<Store class={size} />{:else}<House class={size} />{/if}
	{:else if status === 'COMPLETED'}<CircleCheckBig class={size} />
	{:else}<X class={size} />{/if}
{/snippet}

{#snippet payLabel(text: string)}
	{#if paying}
		<LoaderCircle class="animate-spin" aria-hidden="true" />{m.paying}
	{:else}
		<CreditCard aria-hidden="true" />{text}
	{/if}
{/snippet}

{#snippet cost(label: string, value: string)}
	<div class="flex items-baseline justify-between gap-4">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="text-right font-medium tabular-nums">{value}</dd>
	</div>
{/snippet}

{#snippet line(item: OrderItem)}
	<li class="flex items-center gap-4">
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
	</li>
{/snippet}

<CancelDialog bind:open={confirmCancel} {order} />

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
