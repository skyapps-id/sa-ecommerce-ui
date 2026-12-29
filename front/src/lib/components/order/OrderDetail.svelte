<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { codeMessage, type Order, type OrderItem, type PaymentOptions } from '@sa-ecommerce/api';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Copy from '@lucide/svelte/icons/copy';
	import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
	import Clock from '@lucide/svelte/icons/clock';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import ImageIcon from '@lucide/svelte/icons/image';
	import Info from '@lucide/svelte/icons/info';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import PackageIcon from '@lucide/svelte/icons/package';
	import PackageCheck from '@lucide/svelte/icons/package-check';
	import ReceiptText from '@lucide/svelte/icons/receipt-text';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Store from '@lucide/svelte/icons/store';
	import Truck from '@lucide/svelte/icons/truck';
	import Wallet from '@lucide/svelte/icons/wallet';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import CancelDialog from './CancelDialog.svelte';
	import PaymentCode from './PaymentCode.svelte';
	import PaymentMethods from './PaymentMethods.svelte';
	import Countdown from '#lib/components/flash/Countdown.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah, formatShortDateTime } from '#lib/format.js';
	import { currentLocale, href, store, t } from '#lib/i18n/page.js';
	import { watchOrder } from '#lib/order-events.js';
	import { isClosed, orderEvents, orderSteps, type StepKey } from '#lib/order.js';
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
	const steps = $derived(orderSteps(order));
	// Newest first, like a parcel tracker.
	const events = $derived(orderEvents(order).toReversed());
	const lastDone = $derived(steps.findLastIndex((s) => s.done));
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
	let copied = $state(false);
	async function copyTracking(no: string) {
		try {
			await navigator.clipboard.writeText(no);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// Clipboard refused: the number stays visible to copy by hand.
		}
	}

	function stepLabel(key: StepKey): string {
		return key === 'paid' ? m.steps.paid(formatRupiah(order.total)) : m.steps[key];
	}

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

<div class="space-y-3">
	<!-- Order number, status, progress and what to do now -->
	<section class="overflow-hidden rounded-xl border bg-card" aria-labelledby="order-headline">
		<div
			class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-6"
		>
			{#if backHref}
				<a
					href={backHref}
					class="-ml-2 inline-flex h-10 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground uppercase hover:text-primary"
				>
					<ChevronLeft class="size-4" aria-hidden="true" />{m.back}
					<span class="sr-only">— {m.backToOrders}</span>
				</a>
			{/if}
			<div
				class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:ml-auto sm:justify-end"
			>
				<h1 class="font-medium">
					<span class="text-muted-foreground uppercase">{m.orderNo}</span>
					<span class="font-mono tabular-nums">{order.order_no}</span>
				</h1>
				<span class="hidden h-4 w-px bg-border sm:block" aria-hidden="true"></span>
				<p
					id="order-headline"
					class={cn(
						'font-semibold uppercase',
						pending ? 'text-promo' : closed ? 'text-muted-foreground' : 'text-primary'
					)}
				>
					{(order.is_pickup && m.pickupHeadline[order.status as keyof typeof m.pickupHeadline]) ||
						m.headline[order.status]}
				</p>
			</div>
		</div>

		{#if !closed}
			<ol class="grid grid-cols-5 px-1 pt-6 pb-5 sm:px-4 sm:pt-8 sm:pb-6" aria-label={m.progress}>
				{#each steps as step, i (step.key)}
					<li class="relative flex flex-col items-center px-0.5 text-center sm:px-2">
						{#if i > 0}
							<span
								class={cn(
									'absolute top-4.5 right-1/2 h-1 w-full sm:top-6.5',
									step.done ? 'bg-primary' : 'bg-border'
								)}
								aria-hidden="true"
							></span>
						{/if}
						<span
							class={cn(
								'relative z-10 grid size-10 place-items-center rounded-full border-[3px] bg-card sm:size-14 sm:border-4',
								i === lastDone
									? 'border-primary bg-primary text-primary-foreground'
									: step.done
										? 'border-primary text-primary'
										: 'border-border text-muted-foreground/60'
							)}
							aria-hidden="true"
						>
							{@render stepIcon(step.key)}
						</span>
						<span
							class={cn(
								'mt-2 text-xs leading-snug font-medium sm:text-sm',
								!step.done && 'text-muted-foreground'
							)}
						>
							{stepLabel(step.key)}
							<span class="sr-only">({step.done ? m.stepDone : m.stepNext})</span>
						</span>
						{#if step.done && step.at}
							<span class="mt-0.5 text-[11px] text-muted-foreground tabular-nums sm:text-xs">
								{formatShortDateTime(step.at, locale)}
							</span>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}

		<!-- What the shopper should do or know now -->
		<div
			class={cn(
				'border-t px-4 py-4 sm:px-6',
				pending ? 'bg-promo/5' : closed ? 'bg-muted/50' : 'bg-secondary/40'
			)}
			aria-live="polite"
		>
			{#if failed}
				<p role="alert" class="mb-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
					{failed}
				</p>
			{/if}
			{#if pending}
				<div class="space-y-4">
					<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
						<div class="flex min-w-0 items-start gap-3">
							<Clock class="mt-0.5 size-5 shrink-0 text-promo" aria-hidden="true" />
							<div class="text-sm">
								<p class="font-semibold text-promo">
									{m.payBefore(formatDateTime(order.expires_at, locale))}
								</p>
								{#if !choosing && !open?.code}
									<p class="mt-1 text-muted-foreground">{m.waiting}</p>
								{:else if choosing && order.payment?.status === 'failed'}
									<p class="mt-1 text-muted-foreground">{m.payFailed}</p>
								{/if}
							</div>
						</div>
						<Countdown
							target={order.expires_at}
							{serverTime}
							label={m.timeLeft}
							boxClass="bg-promo text-white"
							onend={reload}
						/>
					</div>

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
			{:else if closed}
				<p class="flex items-start gap-3 text-sm">
					<Info class="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
					<span>
						<span class="block font-medium">
							{order.status === 'EXPIRED' ? m.expiredText : m.cancelledText}
						</span>
						{#if events[0]}
							<span class="block text-muted-foreground">
								{m.closedOn(formatDateTime(events[0].at, locale))}
							</span>
						{/if}
						{#if order.status === 'CANCELLED' && order.paid_at}
							<span class="mt-1 block text-muted-foreground">{m.refundText}</span>
						{/if}
					</span>
				</p>
			{:else}
				{#if order.cancel_request?.status === 'pending'}
					<div class="mb-4 flex items-start gap-3 rounded-lg border bg-card p-3 text-sm">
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
					<div class="mb-4 flex items-start gap-3 rounded-lg border bg-card p-3 text-sm">
						<Info class="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
						<div class="min-w-0">
							<p class="font-semibold">{m.requestRejected}</p>
							<p class="mt-0.5 wrap-break-word text-muted-foreground">
								{m.requestAnswer}: {order.cancel_request.answer}
							</p>
						</div>
					</div>
				{/if}
				<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<p class="flex items-start gap-3 text-sm">
						<Info class="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
						<span>
							{#if order.status === 'PAID'}<span class="block font-medium">{m.paidText}</span>{/if}
							<span
								class={order.status === 'PAID'
									? 'block text-muted-foreground'
									: 'block font-medium'}
							>
								{statusText}
							</span>
						</span>
					</p>
					<div class="flex shrink-0 flex-col gap-2 sm:w-56">
						{#if canReceive}
							<!-- Without JavaScript the form completes at once. -->
							<form
								method="post"
								action="?/complete"
								onsubmit={(e) => {
									e.preventDefault();
									confirmReceive = true;
								}}
							>
								<Button type="submit" class="w-full">
									<PackageCheck aria-hidden="true" />{m.received}
								</Button>
							</form>
						{/if}
						{#if order.status !== 'COMPLETED'}
							<Button
								type="button"
								variant="outline"
								class="w-full bg-card"
								onclick={refresh}
								disabled={refreshing}
							>
								<RefreshCw class={refreshing ? 'animate-spin' : ''} aria-hidden="true" />{m.refresh}
							</Button>
						{/if}
						{#if canCancel}
							<Button
								type="button"
								variant="ghost"
								class="w-full text-muted-foreground"
								onclick={() => (confirmCancel = true)}
							>
								{order.status === 'PROCESSING' ? m.ask : m.cancel}
							</Button>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</section>

	<!-- Where it goes and what happened so far -->
	<section class="overflow-hidden rounded-xl border bg-card" aria-labelledby="sec-where">
		<div class="airmail h-1" aria-hidden="true"></div>
		<div class="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
			<div class="px-4 py-5 sm:px-6">
				<h2 id="sec-where" class="font-heading text-lg font-semibold">
					{order.is_pickup ? m.pickupTitle : m.addressTitle}
				</h2>
				{#if order.address}
					<p class="mt-3 font-medium">{order.address.recipient_name}</p>
					<p class="mt-1 text-sm text-muted-foreground tabular-nums">{order.address.phone}</p>
					<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{addressText}</p>
					{#if order.address.note}
						<p class="mt-2 text-sm text-muted-foreground italic">“{order.address.note}”</p>
					{/if}
				{:else if order.pickup}
					<p class="mt-3 font-medium">{order.pickup.name}</p>
					<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{order.pickup.address}</p>
					{#if order.pickup.hours}
						<p class="mt-2 flex items-start gap-2 text-sm">
							<Clock class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
							<span>
								<span class="sr-only">{t().checkout.pickupHours}: </span>{order.pickup.hours}
							</span>
						</p>
					{/if}
					<p class="mt-2 text-sm text-muted-foreground">
						{order.pickup.instructions || m.pickupText}
					</p>
				{:else}
					<p class="mt-3 flex items-start gap-2 text-sm">
						<Store class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
						{m.pickupText}
					</p>
				{/if}
			</div>

			<div class="border-t px-4 py-5 sm:px-6 md:border-t-0 md:border-l">
				<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<h2 class="font-heading text-lg font-semibold">{m.historyTitle}</h2>
					<p class="flex items-center gap-1.5 text-sm text-muted-foreground">
						{#if order.is_pickup}
							<Store class="size-4" aria-hidden="true" />{m.pickupAt}
						{:else}
							<Truck class="size-4" aria-hidden="true" />{courier}
						{/if}
					</p>
				</div>
				{#if order.shipment?.tracking_no}
					<div class="mt-2 flex items-center gap-1 text-sm">
						<span class="text-muted-foreground">{m.trackingNo}</span>
						<span class="font-mono font-semibold tracking-wide">{order.shipment.tracking_no}</span>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							class="size-9 text-muted-foreground"
							aria-label={m.copy}
							onclick={() => copyTracking(order.shipment!.tracking_no)}
						>
							{#if copied}
								<CircleCheckBig class="text-primary" aria-hidden="true" />
							{:else}
								<Copy aria-hidden="true" />
							{/if}
						</Button>
						<span class="sr-only" aria-live="polite">{copied ? m.copied : ''}</span>
					</div>
				{:else if order.shipment}
					<p class="mt-1 text-xs text-muted-foreground">{m.storeCourierNoTracking}</p>
				{:else if !order.is_pickup && !closed && order.status !== 'COMPLETED'}
					<p class="mt-1 text-xs text-muted-foreground">{m.trackingSoon}</p>
				{/if}
				<ol class="mt-4">
					{#each events as e, i (e.status + e.at)}
						<li class="relative flex gap-3 pb-5 last:pb-0">
							{#if i < events.length - 1}
								<span class="absolute top-5 bottom-0 left-2.25 w-px bg-border" aria-hidden="true"
								></span>
							{/if}
							<span class="flex w-5 shrink-0 justify-center pt-0.5" aria-hidden="true">
								{#if i === 0}
									<span class="size-4 rounded-full bg-primary ring-4 ring-primary/20"></span>
								{:else}
									<span class="mt-1 size-2.5 rounded-full bg-muted-foreground/40"></span>
								{/if}
							</span>
							<div class="grid min-w-0 flex-1 gap-x-4 gap-y-0.5 text-sm sm:grid-cols-[8.5rem_1fr]">
								<time datetime={e.at} class="text-muted-foreground tabular-nums">
									{formatShortDateTime(e.at, locale)}
								</time>
								<div class="min-w-0">
									<p class={cn('font-medium', i === 0 && 'text-primary')}>
										{eventText(e.status).title}
									</p>
									<p class={i === 0 ? 'text-primary/80' : 'text-muted-foreground'}>
										{e.status === 'PAID' && method
											? `${m.events.PAID.text} (${method})`
											: e.status === 'SHIPPED' && !order.is_pickup
												? `${m.events.SHIPPED.text} ${courier}${order.shipment?.tracking_no ? ` · ${order.shipment.tracking_no}` : ''}`
												: eventText(e.status).text}
									</p>
								</div>
							</div>
						</li>
					{/each}
				</ol>
			</div>
		</div>
	</section>

	<!-- What was bought and what it cost -->
	<section class="overflow-hidden rounded-xl border bg-card" aria-labelledby="sec-items">
		<h2
			id="sec-items"
			class="flex items-center gap-2 border-b px-4 py-3 text-sm font-semibold sm:px-6"
		>
			<Store class="size-4 text-primary" aria-hidden="true" />{store().name}
			<span class="sr-only">— {m.items}</span>
		</h2>
		<ul class="divide-y">
			{#each order.items as item (item.variant_id)}
				{@render line(item)}
			{/each}
		</ul>
		<dl class="divide-y border-t bg-muted/30 text-sm">
			{@render cost(m.itemSubtotal, formatRupiah(order.subtotal))}
			{@render cost(
				m.shippingFee,
				order.shipping_cost === '0' ? t().checkout.free : formatRupiah(order.shipping_cost)
			)}
			{#if order.discount !== '0'}
				{@render cost(m.discount, `-${formatRupiah(order.discount)}`)}
			{/if}
			<div
				class="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-4 sm:grid-cols-[1fr_14rem] sm:px-6"
			>
				<dt class="text-right text-muted-foreground">{m.grandTotal}</dt>
				<dd class="text-right text-2xl font-bold text-primary tabular-nums">
					{formatRupiah(order.total)}
				</dd>
			</div>
			{@render cost(m.paymentMethod, method || m.notPaid)}
		</dl>
	</section>

	<!-- Who ordered -->
	<section
		class="rounded-xl border bg-card px-4 py-4 text-sm sm:px-6"
		aria-labelledby="sec-contact"
	>
		<div class="grid gap-4 sm:grid-cols-2">
			<div>
				<h2 id="sec-contact" class="font-semibold">{m.contactTitle}</h2>
				<p class="mt-1">{order.contact_name}</p>
				<p class="text-muted-foreground">{order.email} · {order.phone}</p>
			</div>
			{#if order.note}
				<div>
					<h2 class="font-semibold">{m.note}</h2>
					<p class="mt-1 whitespace-pre-line text-muted-foreground">{order.note}</p>
				</div>
			{/if}
		</div>
		{#if guest}
			<p class="mt-4 flex items-start gap-2 border-t pt-3 text-muted-foreground">
				<Info class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.keepLink}
			</p>
		{/if}
	</section>
</div>

{#snippet stepIcon(key: StepKey)}
	{#if key === 'placed'}<ReceiptText class="size-4 sm:size-6" />
	{:else if key === 'paid'}<Wallet class="size-4 sm:size-6" />
	{:else if key === 'shipped'}<Truck class="size-4 sm:size-6" />
	{:else if key === 'received'}<PackageCheck class="size-4 sm:size-6" />
	{:else if key === 'prepared'}<PackageIcon class="size-4 sm:size-6" />
	{:else if key === 'pickedUp'}<Store class="size-4 sm:size-6" />
	{:else}<CircleCheckBig class="size-4 sm:size-6" />{/if}
{/snippet}

{#snippet payLabel(text: string)}
	{#if paying}
		<LoaderCircle class="animate-spin" aria-hidden="true" />{m.paying}
	{:else}
		<CreditCard aria-hidden="true" />{text}
	{/if}
{/snippet}

{#snippet cost(label: string, value: string)}
	<div class="grid grid-cols-[1fr_auto] gap-4 px-4 py-3 sm:grid-cols-[1fr_14rem] sm:px-6">
		<dt class="text-right text-muted-foreground">{label}</dt>
		<dd class="text-right tabular-nums">{value}</dd>
	</div>
{/snippet}

{#snippet line(item: OrderItem)}
	<li class="flex gap-3 px-4 py-4 sm:gap-4 sm:px-6">
		<a
			href={href(`/products/${item.product_slug}`)}
			class="block size-20 shrink-0 overflow-hidden rounded-md border bg-muted"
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
			<a href={href(`/products/${item.product_slug}`)} class="line-clamp-2 hover:underline">
				{item.product_name}
			</a>
			{#if item.variant_label}
				<p class="mt-0.5 text-muted-foreground">{item.variant_label}</p>
			{/if}
			<p class="mt-0.5">x{item.quantity}</p>
		</div>
		<div class="text-right text-sm tabular-nums">
			<p class="font-medium">{formatRupiah(item.line_total)}</p>
			{#if item.quantity > 1}
				<p class="text-xs text-muted-foreground">{formatRupiah(item.price)} / pcs</p>
			{/if}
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
