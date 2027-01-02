<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import type { MarketplaceOrder } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ViewCell from '#lib/components/stock/ViewCell.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import OrderBadges from './OrderBadges.svelte';
	import ReturnGoodsDialog from './ReturnGoodsDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { eventText, needsOf, sellerCenter, type Need } from '#lib/marketplace.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	let { order }: { order: MarketplaceOrder } = $props();

	const m = $derived(t());
	const mo = $derived(m.marketplace.orders);
	const queryClient = useQueryClient();
	const GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_5rem_8rem_8rem] md:gap-2';

	const shopsQ = createQuery(() => ({
		queryKey: ['marketplace', 'shops'],
		queryFn: () => api.admin.marketplace.shops()
	}));
	const shop = $derived(shopsQ.data?.find((s) => s.id === order.shop_id));
	const needs = $derived(needsOf(order));
	const help = (n: Need): string => {
		switch (n) {
			case 'unmapped':
				return mo.help.unmapped(order.hold_note);
			case 'stock':
				return mo.help.stock(order.hold_note);
			default:
				return mo.help[n];
		}
	};
	const fees = $derived(Object.entries(order.fee_details).filter(([, v]) => Number(v) !== 0));
	const settled = $derived(order.payout !== null);
	// The newest first: that is what one comes to look for.
	const events = $derived([...order.events].reverse());

	let busy = $state(false);
	let returnOpen = $state(false);

	function changed(next: MarketplaceOrder, message: string) {
		queryClient.setQueryData(['marketplace', 'order', next.id], next);
		for (const key of [['marketplace', 'orders'], ['inventory'], ['cash'], ['reports']]) {
			void queryClient.invalidateQueries({ queryKey: key });
		}
		toast.success(message);
	}

	async function refresh() {
		busy = true;
		try {
			changed(await api.admin.marketplace.refreshOrder(order.id), mo.refreshed);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	const lineOf = (id: string) => order.lines.find((l) => l.id === id);
	const named = (l: { name: string; variation: string }) =>
		[l.name, l.variation].filter(Boolean).join(' · ');
</script>

<PageHeader title={mo.title1(order.number)} back={{ href: '/marketplace/orders', label: mo.back }}>
	{#snippet actions()}
		{#if shop}
			<Button
				variant="outline"
				href={sellerCenter(shop.mode, PUBLIC_API_BASE_URL)}
				target="_blank"
				rel="noopener"
			>
				<ExternalLinkIcon aria-hidden="true" />{mo.sellerCenter}
			</Button>
		{/if}
		{#if may('marketplace.manage') && shop?.status === 'connected'}
			<Button variant="outline" disabled={busy} onclick={refresh}>
				<RefreshCwIcon
					class={cn(busy && 'animate-spin motion-reduce:animate-none')}
					aria-hidden="true"
				/>{mo.refresh}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="space-y-4">
	{#each needs as n (n)}
		<div
			class="flex flex-wrap items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4"
		>
			<TriangleAlertIcon class="size-5 shrink-0 text-warning-text" aria-hidden="true" />
			<div class="min-w-0 flex-1 basis-60 text-sm">
				<p class="font-medium">{mo.needs[n]}</p>
				<p class="wrap-anywhere text-muted-foreground">{help(n)}</p>
			</div>
			{#if n === 'unmapped' && may('marketplace.manage')}
				<Button size="sm" href="/marketplace/orders?tab=products&mapped=false">
					{mo.openProducts}
				</Button>
			{:else if n === 'stock' && canOpen('/stocks')}
				<Button size="sm" variant="outline" href="/stocks">{mo.openStock}</Button>
			{:else if n === 'goods' && may('marketplace.manage')}
				<Button size="sm" onclick={() => (returnOpen = true)}>{mo.takeBack}</Button>
			{/if}
		</div>
	{/each}
	{#if order.hold === 'external'}
		<p class="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
			{mo.help.external}
		</p>
	{/if}

	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mo.buyer}>
		<div class="mb-3 flex flex-wrap gap-1"><OrderBadges {order} /></div>
		<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
			<ViewField label={mo.shop} value={order.shop} />
			<ViewField label={mo.orderedAt} value={formatDateTime(order.ordered_at, locale.current)} />
			<ViewField label={mo.buyer} value={order.buyer} />
			<ViewField
				label={mo.recipient}
				value={[order.recipient, order.city].filter(Boolean).join(', ')}
			/>
			<ViewField label={mo.carrier} value={order.carrier} />
			<ViewField label={mo.tracking} value={order.tracking_no} />
			<ViewField label={mo.warehouse} value={order.warehouse} />
			<ViewField label={mo.stock} value={mo.stockStates[order.stock_state]} />
			{#if order.cancel_reason}
				<ViewField label={mo.cancelReason} value={order.cancel_reason} wrapClass="sm:col-span-2" />
			{/if}
		</dl>
	</section>

	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mo.items}>
		<div class="rounded-lg border">
			<div
				class={cn('hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground', GRID)}
				aria-hidden="true"
			>
				<span>{mo.item}</span>
				<span class="text-right">{mo.qty}</span>
				<span class="text-right">{mo.price}</span>
				<span class="text-right">{mo.amount}</span>
			</div>
			<ul>
				{#each order.lines as l (l.id)}
					<li class={cn('grid gap-1 border-b px-3 py-2.5 text-sm last:border-b-0', GRID)}>
						<div class="min-w-0">
							{#if l.product_id && canOpen('/products')}
								<a href="/products/{l.product_id}" class="font-medium hover:underline">
									{named(l)}
								</a>
							{:else}
								<span class="font-medium">{named(l)}</span>
							{/if}
							<p class="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
								{#if l.sku}<span class="font-mono">{l.sku}</span>{/if}
								{#if !l.variant_id && order.hold !== 'external'}
									<span class="text-warning-text">{mo.unmappedLine}</span>
								{/if}
							</p>
							{#if l.returned_qty}
								<p class="text-xs text-warning-text">{mo.returnedN(l.returned_qty)}</p>
							{/if}
						</div>
						<ViewCell label={mo.qty}>{l.qty}</ViewCell>
						<ViewCell label={mo.price}>{formatRupiah(l.unit_price)}</ViewCell>
						<ViewCell label={mo.amount} class="font-medium">{formatRupiah(l.line_amount)}</ViewCell>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<div class="grid items-start gap-4 lg:grid-cols-2">
		<section
			class="rounded-xl border bg-card p-4 shadow-xs lg:order-2"
			aria-labelledby="market-money"
		>
			<h2 id="market-money" class="font-semibold">{mo.money}</h2>
			<dl class="mt-3 space-y-2 text-sm">
				{@render sum(mo.goods, order.goods)}
				{#if Number(order.discount)}{@render sum(mo.discount, order.discount, true)}{/if}
				{@render sum(mo.paidTotal, order.total, false, 'border-t pt-2 font-medium')}
				{#if settled}
					{@render sum(mo.fee, order.fee, true)}
					{#each fees as [key, v] (key)}
						{@render sum(mo.fees[key] ?? key, v, false, 'pl-4 text-xs text-muted-foreground')}
					{/each}
					{#if Number(order.tax)}{@render sum(mo.tax, order.tax, true)}{/if}
					{#if Number(order.voucher)}{@render sum(mo.voucher, order.voucher, true)}{/if}
					{#if Number(order.refund)}{@render sum(mo.refund, order.refund, true)}{/if}
					{@render sum(
						mo.received,
						order.payout ?? '0',
						false,
						'border-t pt-2 text-base font-semibold'
					)}
				{/if}
			</dl>
			<p class="mt-3 text-xs text-muted-foreground">
				{#if order.settled_at && Number(order.payout)}
					{mo.intoAccount(order.cash_account, formatDateTime(order.settled_at, locale.current))}
				{:else if !settled && order.status !== 'cancelled' && order.hold !== 'external'}
					{mo.waitingMoney}
				{/if}
			</p>
		</section>

		<div class="space-y-4">
			{#if order.returns.length}
				<section class="rounded-xl border bg-card p-4 shadow-xs" aria-labelledby="market-returns">
					<h2 id="market-returns" class="font-semibold">{mo.returns}</h2>
					<ul class="mt-2 divide-y text-sm">
						{#each order.returns as r (r.id)}
							<li class="py-2.5">
								<ul>
									{#each r.lines as rl (rl.line_id)}
										{const l = $derived(lineOf(rl.line_id))}
										<li>
											{rl.qty}× {l ? named(l) : ''}
											{#if !rl.restock}
												<span class="text-warning-text">({mo.writtenOff})</span>
											{/if}
										</li>
									{/each}
								</ul>
								<p class="text-xs text-muted-foreground">
									{[formatDateTime(r.created_at, locale.current), r.created_name, r.note]
										.filter(Boolean)
										.join(' · ')}
								</p>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
			<section class="rounded-xl border bg-card p-4 shadow-xs" aria-labelledby="market-history">
				<h2 id="market-history" class="font-semibold">{mo.history}</h2>
				<ol class="mt-3 space-y-3 border-l pl-4 text-sm">
					{#each events as e, i (i)}
						{const text = $derived(eventText(e, m, formatRupiah))}
						<li class="relative">
							<span
								class="absolute top-1.5 -left-[1.3rem] size-2 rounded-full {i === 0
									? 'bg-primary'
									: 'bg-border'}"
								aria-hidden="true"
							></span>
							<p class="font-medium">{text.title}</p>
							{#if text.note}<p class="wrap-anywhere text-muted-foreground">{text.note}</p>{/if}
							<p class="text-xs text-muted-foreground">
								{[formatDateTime(e.at, locale.current), e.admin].filter(Boolean).join(' · ')}
							</p>
						</li>
					{/each}
				</ol>
			</section>
		</div>
	</div>
</div>

{#snippet sum(label: string, value: string, less = false, extra = '')}
	<div class={cn('flex items-baseline justify-between gap-3', extra)}>
		<dt>{label}</dt>
		<dd class="tabular-nums">{less && Number(value) ? '−' : ''}{formatRupiah(value)}</dd>
	</div>
{/snippet}

<ReturnGoodsDialog bind:open={returnOpen} {order} ondone={(o) => changed(o, mo.returned)} />
