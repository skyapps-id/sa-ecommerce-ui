<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import PrinterIcon from '@lucide/svelte/icons/printer';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { addressLine } from '#lib/orders.js';
	import { formatDate, formatQty, stockName } from '#lib/stock.js';
	import { isOwing } from '#lib/storesales.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const ms = $derived(t().storeSales);
	const mr = $derived(ms.receipt);
	const id = $derived(page.params.id ?? '');

	const saleQ = createQuery(() => ({
		queryKey: ['store-sales', 'detail', id],
		queryFn: () => api.admin.storeSales.get(id)
	}));
	const storeQ = createQuery(() => ({
		queryKey: ['settings', 'store'],
		queryFn: () => api.admin.settings.store()
	}));
	const branch = $derived(saleQ.data?.branch_id);
	const shippingQ = createQuery(() => ({
		queryKey: ['branches', branch, 'shipping'],
		queryFn: () => api.admin.branches.shipping(branch ?? ''),
		enabled: !!branch
	}));
	const failed = $derived(saleQ.error ?? storeQ.error ?? shippingQ.error);
	// All three read at once: a query only reports changes of what was read from it.
	const loaded = $derived({
		sale: saleQ.data,
		store: storeQ.data,
		origin: shippingQ.data?.origin
	});
	const sale = $derived(loaded.sale);
	const store = $derived(loaded.store);
	const origin = $derived(loaded.origin);
	const posted = $derived(sale?.status === 'posted');
	const address = $derived(origin?.address_line ? addressLine(origin) : (store?.address ?? ''));
</script>

<svelte:head>
	<title>{mr.title} {sale?.number ?? ''}</title>
	<!-- The printer's own paper: a roll or a sheet. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- a fixed string of our own -->
	{@html '<style>@page { margin: 4mm } @media print { html, body { background: #fff } }</style>'}
</svelte:head>

<div class="space-y-4 print:hidden">
	<Button href="/store-sales/{id}" variant="ghost" size="sm" class="-ml-2 w-fit">
		<ArrowLeftIcon aria-hidden="true" />{mr.back}
	</Button>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="text-2xl font-semibold tracking-tight">{mr.title}</h1>
		<Button disabled={!posted || !store || !origin || !!failed} onclick={() => window.print()}>
			<PrinterIcon aria-hidden="true" />{mr.print}
		</Button>
	</div>
	<p class="text-sm text-muted-foreground">{mr.help}</p>
</div>

{#if failed}
	<p class="rounded-lg border py-10 text-center text-destructive">{errorMessage(failed)}</p>
{:else if !sale || !store || !origin}
	<Skeleton class="mx-auto h-96 w-72" />
{:else if !posted}
	<p class="rounded-lg border py-10 text-center text-muted-foreground">{mr.notPosted}</p>
{:else}
	<!-- Paper is white in any theme. -->
	<article
		class="mx-auto w-full max-w-[72mm] border bg-white p-3 text-xs leading-snug text-black tabular-nums print:mx-0 print:border-0 print:p-0"
	>
		<header class="text-center">
			<p class="text-base font-semibold">{store.name}</p>
			<p class="font-medium">{sale.branch}</p>
			{#if address}<p class="whitespace-pre-line">{address}</p>{/if}
			{#if origin.phone || store.phone}<p>{origin.phone || store.phone}</p>{/if}
		</header>
		<dl class="mt-2 border-t border-dashed border-black pt-2">
			{@render row(ms.number, sale.number ?? '')}
			{@render row(ms.date, formatDateTime(sale.sold_at ?? undefined, locale.current))}
			{@render row(mr.cashier, sale.posted_name)}
			{#if sale.buyer_name}{@render row(ms.customer, sale.buyer_name)}{/if}
		</dl>
		<ul class="mt-2 space-y-1.5 border-t border-dashed border-black pt-2">
			{#each sale.lines as l (l.id)}
				{const off = $derived(
					Math.round(Number(l.qty) * Number(l.unit_price)) - Math.round(Number(l.net_amount))
				)}
				<li class="break-inside-avoid">
					<p class="font-medium">{stockName(l.item.product_name, l.item.variant_label)}</p>
					<div class="flex justify-between gap-2">
						<span>
							{formatQty(l.qty, locale.current)}
							{l.item.unit_code} × {formatRupiah(l.unit_price)}
						</span>
						<span>{formatRupiah(String(Number(l.net_amount) + off))}</span>
					</div>
					{#if off > 0}
						<div class="flex justify-between gap-2">
							<span>{ms.lineDiscount}</span><span>-{formatRupiah(String(off))}</span>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
		<dl class="mt-2 border-t border-dashed border-black pt-2">
			{#if Number(sale.discount_amount)}
				{@render row(ms.subtotal, formatRupiah(sale.goods_amount))}
				{@render row(ms.discountTotal, `-${formatRupiah(sale.discount_amount)}`)}
			{/if}
			<div class="flex justify-between gap-2 text-sm font-semibold">
				<dt>{ms.total}</dt>
				<dd>{formatRupiah(sale.total_amount)}</dd>
			</div>
			{#if sale.payment_method === 'credit'}
				{@render row(ms.payment, ms.methods.credit)}
				{#if Number(sale.down_amount)}
					{@render row(ms.down, formatRupiah(sale.down_amount))}
				{/if}
				{#each sale.payments as p (p.id)}
					{@render row(formatDate(p.business_date, locale.current), formatRupiah(p.amount))}
				{/each}
			{:else}
				{@render row(
					ms.methods[sale.payment_method],
					formatRupiah(sale.received_amount ?? sale.total_amount)
				)}
			{/if}
			{#if sale.received_amount}{@render row(ms.change, formatRupiah(sale.change_amount))}{/if}
			{#if Number(sale.returned_amount)}
				{@render row(ms.returned, `-${formatRupiah(sale.returned_amount)}`)}
			{/if}
			{#if sale.payment_method === 'credit'}
				<div class="flex justify-between gap-2 font-semibold">
					<dt>{ms.owed}</dt>
					<dd>{formatRupiah(sale.owed_amount)}</dd>
				</div>
				{#if isOwing(sale) && sale.due_date}
					{@render row(ms.dueDate, formatDate(sale.due_date, locale.current))}
				{/if}
			{/if}
		</dl>
		<p class="mt-3 text-center">{mr.thanks}</p>
	</article>
{/if}

{#snippet row(label: string, value: string)}
	<div class="flex justify-between gap-3">
		<dt class="shrink-0">{label}</dt>
		<dd class="min-w-0 text-right wrap-anywhere">{value}</dd>
	</div>
{/snippet}
