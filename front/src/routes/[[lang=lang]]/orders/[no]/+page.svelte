<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { codeMessage, type OrderItem } from '@sa-ecommerce/api';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Clock from '@lucide/svelte/icons/clock';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import ImageIcon from '@lucide/svelte/icons/image';
	import Info from '@lucide/svelte/icons/info';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Store from '@lucide/svelte/icons/store';
	import Truck from '@lucide/svelte/icons/truck';
	import Seo from '#lib/components/Seo.svelte';
	import OrderStatusBadge from '#lib/components/order/OrderStatusBadge.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());
	const order = $derived(data.order);
	const pending = $derived(order.status === 'PENDING_PAYMENT');
	const paid = $derived(
		['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED'].includes(order.status)
	);
	const failed = $derived(
		form && 'code' in form && form.code ? codeMessage(form.code, locale) : ''
	);

	let paying = $state(false);
	let refreshing = $state(false);
	let confirmCancel = $state(false);
	let cancelling = $state(false);

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		refreshing = false;
	}

	const addressText = $derived.by(() => {
		const a = order.address;
		if (!a) return [];
		return [
			a.address_line,
			[a.village, a.district].filter(Boolean).join(', '),
			[[a.city, a.province].filter(Boolean).join(', '), a.postal_code].filter(Boolean).join(' ')
		].filter(Boolean);
	});
</script>

<Seo title={m.title(order.order_no)} noindex />

<div class="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-2xl font-bold">{m.title(order.order_no)}</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.placedOn(formatDateTime(order.created_at, locale))}
			</p>
		</div>
		<OrderStatusBadge status={order.status} class="px-3 py-1 text-sm" />
	</div>

	{#if form && 'cancelled' in form}
		<p role="status" class="sr-only">{m.cancelled}</p>
	{/if}
	{#if failed}
		<p role="alert" class="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
			{failed}
		</p>
	{/if}

	<!-- What the shopper should do or know now. -->
	<section class="mt-6 rounded-xl border bg-card p-4 sm:p-6" aria-live="polite">
		{#if pending}
			<div class="flex items-start gap-3">
				<span class="grid size-10 shrink-0 place-items-center rounded-full bg-promo/10 text-promo">
					<Clock class="size-5" aria-hidden="true" />
				</span>
				<div class="min-w-0 flex-1">
					<p class="text-sm text-muted-foreground">{m.total}</p>
					<p class="text-2xl font-bold text-primary tabular-nums">{formatRupiah(order.total)}</p>
					<p class="mt-1 text-sm font-medium text-promo">
						{m.payBefore(formatDateTime(order.expires_at, locale))}
					</p>
					{#if order.payment?.status === 'pending' && order.payment.redirect_url}
						<p class="mt-3 text-sm text-muted-foreground">{m.waiting}</p>
					{/if}
				</div>
			</div>
			<div class="mt-5 flex flex-col gap-2 sm:flex-row">
				<form
					method="post"
					action="?/pay"
					class="sm:flex-1"
					{@attach enhance(() => {
						paying = true;
						return async ({ result, update }) => {
							if (result.type === 'redirect') {
								window.location.assign(result.location);
								return;
							}
							paying = false;
							await update();
						};
					})}
				>
					<Button type="submit" size="lg" class="w-full" disabled={paying}>
						{#if paying}
							<LoaderCircle class="animate-spin" aria-hidden="true" />{m.paying}
						{:else}
							<CreditCard aria-hidden="true" />{m.pay}
						{/if}
					</Button>
				</form>
				<Button
					type="button"
					size="lg"
					variant="outline"
					onclick={refresh}
					disabled={refreshing}
					class="sm:w-auto"
				>
					<RefreshCw class={refreshing ? 'animate-spin' : ''} aria-hidden="true" />{m.refresh}
				</Button>
			</div>
			<div class="mt-2 text-center sm:text-left">
				<!-- Without JavaScript the form cancels at once. -->
				<form
					method="post"
					action="?/cancel"
					onsubmit={(e) => {
						e.preventDefault();
						confirmCancel = true;
					}}
				>
					<Button type="submit" variant="link" class="h-11 px-0 text-muted-foreground">
						{m.cancel}
					</Button>
				</form>
			</div>
		{:else if paid}
			<div class="flex items-start gap-3">
				<span
					class="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
				>
					<CircleCheck class="size-5" aria-hidden="true" />
				</span>
				<div>
					<p class="font-semibold">{m.paidText}</p>
					{#if order.is_pickup}<p class="mt-1 text-sm text-muted-foreground">
							{m.pickupReady}
						</p>{/if}
				</div>
			</div>
		{:else}
			<div class="flex items-start gap-3">
				<span
					class="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
				>
					<CircleX class="size-5" aria-hidden="true" />
				</span>
				<p class="pt-2 font-medium">
					{order.status === 'EXPIRED' ? m.expiredText : m.cancelledText}
				</p>
			</div>
		{/if}
	</section>

	{#if data.guest}
		<p class="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
			<Info class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.keepLink}
		</p>
	{/if}

	<div class="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
		<section class="rounded-xl border bg-card" aria-labelledby="sec-items">
			<h2 id="sec-items" class="border-b px-4 py-3 font-semibold sm:px-5">{m.items}</h2>
			<ul class="divide-y">
				{#each order.items as item (item.variant_id)}
					{@render line(item)}
				{/each}
			</ul>
			<dl class="space-y-2 border-t px-4 py-4 text-sm sm:px-5">
				<div class="flex justify-between gap-4">
					<dt class="text-muted-foreground">{m.subtotal}</dt>
					<dd class="tabular-nums">{formatRupiah(order.subtotal)}</dd>
				</div>
				<div class="flex justify-between gap-4">
					<dt class="text-muted-foreground">{m.shipping}</dt>
					<dd class="tabular-nums">
						{order.shipping_cost === '0' ? t().checkout.free : formatRupiah(order.shipping_cost)}
					</dd>
				</div>
				<div class="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
					<dt>{m.total}</dt>
					<dd class="text-primary tabular-nums">{formatRupiah(order.total)}</dd>
				</div>
			</dl>
		</section>

		<div class="space-y-4">
			<section class="rounded-xl border bg-card p-4 text-sm" aria-labelledby="sec-delivery">
				<h2 id="sec-delivery" class="font-semibold">{m.delivery}</h2>
				<p class="mt-2 flex items-center gap-2">
					{#if order.is_pickup}
						<Store class="size-4 text-primary" aria-hidden="true" />{m.pickupAt}
					{:else}
						<Truck class="size-4 text-primary" aria-hidden="true" />
						{order.courier_code === 'store'
							? order.courier_name
							: `${order.courier_name} ${order.service_name}`}
					{/if}
				</p>
				{#if order.shipping_etd}
					<p class="mt-1 text-muted-foreground">{t().checkout.etd(order.shipping_etd)}</p>
				{/if}
				{#if order.address}
					<h3 class="mt-4 font-semibold">{m.shipTo}</h3>
					<p class="mt-1">{order.address.recipient_name} · {order.address.phone}</p>
					<p class="mt-1 flex gap-2 text-muted-foreground">
						<MapPin class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{addressText.join(', ')}</span>
					</p>
				{/if}
			</section>

			<section class="rounded-xl border bg-card p-4 text-sm" aria-labelledby="sec-contact">
				<h2 id="sec-contact" class="font-semibold">{m.contact}</h2>
				<p class="mt-2">{order.contact_name}</p>
				<p class="text-muted-foreground">{order.email}</p>
				<p class="text-muted-foreground">{order.phone}</p>
				{#if order.payment?.method}
					<h3 class="mt-4 font-semibold">{m.payment}</h3>
					<p class="mt-1 text-muted-foreground">{order.payment.method}</p>
				{/if}
				{#if order.note}
					<h3 class="mt-4 font-semibold">{m.note}</h3>
					<p class="mt-1 whitespace-pre-line text-muted-foreground">{order.note}</p>
				{/if}
			</section>
		</div>
	</div>
</div>

{#snippet line(item: OrderItem)}
	<li class="flex gap-3 px-4 py-3 sm:px-5">
		<a
			href={href(`/products/${item.product_slug}`)}
			class="block size-16 shrink-0 overflow-hidden rounded-md bg-muted"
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
				href={href(`/products/${item.product_slug}`)}
				class="line-clamp-2 font-medium hover:underline"
			>
				{item.product_name}
			</a>
			{#if item.variant_label}<p class="text-muted-foreground">{item.variant_label}</p>{/if}
			<p class="text-muted-foreground tabular-nums">
				{m.qtyTimes(item.quantity, formatRupiah(item.price))}
			</p>
		</div>
		<p class="text-sm font-medium tabular-nums">{formatRupiah(item.line_total)}</p>
	</li>
{/snippet}

<AlertDialog.Root
	bind:open={
		() => confirmCancel,
		(open) => {
			if (!cancelling) confirmCancel = open;
		}
	}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.cancelTitle}</AlertDialog.Title>
			<AlertDialog.Description>{m.cancelText}</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			method="post"
			action="?/cancel"
			{@attach enhance(() => {
				cancelling = true;
				return async ({ update }) => {
					await update();
					cancelling = false;
					confirmCancel = false;
				};
			})}
		>
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={cancelling}>{m.keep}</AlertDialog.Cancel>
				<Button
					type="submit"
					class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					disabled={cancelling}
				>
					{#if cancelling}<LoaderCircle class="animate-spin" aria-hidden="true" />{m.cancelling}
					{:else}{m.cancel}{/if}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>
