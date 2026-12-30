<script lang="ts">
	import DiscountLabel from '#lib/components/promo/DiscountLabel.svelte';
	import { discountRows, fullShipping } from '#lib/promotions.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Printer from '@lucide/svelte/icons/printer';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, store, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t().orders);
	const c = $derived(m.invoice);
	const s = $derived(store());
	const locale = $derived(currentLocale());
	const order = $derived(data.order);
	const cancelled = $derived(order.status === 'CANCELLED');
	const method = $derived(
		order.payment?.status === 'paid' && order.payment.method
			? (m.methods[order.payment.method] ?? order.payment.method)
			: ''
	);
	const address = $derived(
		order.address
			? [
					order.address.address_line,
					order.address.village,
					order.address.district,
					order.address.city,
					order.address.province,
					order.address.postal_code
				]
					.filter(Boolean)
					.join(', ')
			: ''
	);
</script>

<Seo title="{c.title} {data.invoice.number}" noindex />

<div class="bg-muted/40 print:bg-white">
	<div class="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
		<div class="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
			<a
				href={href(`/orders/${order.order_no}`)}
				class="-ml-2 inline-flex h-10 items-center gap-2 rounded-md px-2 text-sm font-medium text-muted-foreground hover:text-primary"
			>
				<ArrowLeft class="size-4" aria-hidden="true" />{c.back}
			</a>
			<Button type="button" onclick={() => window.print()}>
				<Printer aria-hidden="true" />{c.print}
			</Button>
		</div>

		<article
			class="rounded-2xl border bg-card p-5 text-sm sm:p-8 print:rounded-none print:border-0 print:p-0"
		>
			<header class="flex flex-wrap items-start justify-between gap-6 border-b pb-6">
				<div class="max-w-xs min-w-0">
					{#if s.logo_url}
						<img src={s.logo_url} alt={s.name} class="h-10 w-auto max-w-48 object-contain" />
					{/if}
					{#if s.show_name || !s.logo_url}
						<p class="font-heading text-xl font-semibold text-primary">{s.name}</p>
					{/if}
					{#if s.address}<p class="mt-1 whitespace-pre-line text-muted-foreground">
							{s.address}
						</p>{/if}
					{#each [s.phone, s.email].filter(Boolean) as line (line)}
						<p class="text-muted-foreground">{line}</p>
					{/each}
				</div>
				<div class="sm:text-right">
					<h1 class="text-2xl font-semibold">{c.title}</h1>
					<p class="mt-1 font-semibold tabular-nums">{data.invoice.number}</p>
					<p
						class="mt-2 inline-block rounded-md border px-2 py-0.5 font-semibold {cancelled
							? 'border-destructive text-destructive'
							: 'border-emerald-700 text-emerald-700'}"
					>
						{cancelled ? c.cancelled : c.paid}
					</p>
				</div>
			</header>

			<div class="grid gap-6 border-b py-6 sm:grid-cols-3">
				<div class="min-w-0">
					<h2 class="font-semibold">{c.billTo}</h2>
					<p class="mt-1">{order.contact_name}</p>
					<p class="break-all text-muted-foreground">{order.email}</p>
					<p class="text-muted-foreground">{order.phone}</p>
				</div>
				<div class="min-w-0">
					<h2 class="font-semibold">{order.is_pickup ? c.pickup : c.shipTo}</h2>
					{#if order.address}
						<p class="mt-1">{order.address.recipient_name}</p>
						<p class="text-muted-foreground">{address}</p>
					{:else if order.pickup}
						<p class="mt-1">{order.pickup.name}</p>
						<p class="text-muted-foreground">{order.pickup.address}</p>
					{/if}
				</div>
				<dl class="space-y-1">
					{@render fact(c.date, formatDateTime(data.invoice.issued_at, locale))}
					{@render fact(m.orderNo, order.order_no)}
					{#if method}{@render fact(m.paymentMethod, method)}{/if}
				</dl>
			</div>

			<table class="mt-6 w-full">
				<thead>
					<tr class="border-b text-left">
						<th scope="col" class="pb-2 font-semibold">{c.product}</th>
						<th scope="col" class="hidden pb-2 pl-4 text-right font-semibold sm:table-cell">
							{c.qty}
						</th>
						<th scope="col" class="hidden pb-2 pl-4 text-right font-semibold sm:table-cell">
							{c.price}
						</th>
						<th scope="col" class="pb-2 pl-4 text-right font-semibold">{c.lineTotal}</th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#each order.items as item (item.variant_id)}
						<tr class="break-inside-avoid align-top tabular-nums">
							<td class="py-3">
								<p class="font-medium">{item.product_name}</p>
								<p class="text-muted-foreground">
									{[item.variant_label, item.sku].filter(Boolean).join(' · ')}
								</p>
								<p class="text-muted-foreground sm:hidden">
									{m.qtyTimes(item.quantity, formatRupiah(item.price))}
								</p>
							</td>
							<td class="hidden py-3 pl-4 text-right sm:table-cell">{item.quantity}</td>
							<td class="hidden py-3 pl-4 text-right whitespace-nowrap sm:table-cell">
								{formatRupiah(item.price)}
							</td>
							<td class="py-3 pl-4 text-right whitespace-nowrap">
								{formatRupiah(item.line_total)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>

			<dl class="mt-2 ml-auto break-inside-avoid space-y-2 border-t pt-4 sm:max-w-xs">
				{@render sum(m.itemSubtotal, formatRupiah(order.subtotal))}
				{@render sum(
					m.shippingFee,
					fullShipping(order) === '0' ? t().checkout.free : formatRupiah(fullShipping(order))
				)}
				{#each discountRows(order, m.discount, currentLocale()) as d, i (i)}
					{@render sum(d.label, `-${formatRupiah(d.amount)}`, d.detail)}
				{/each}
				<div class="flex items-baseline justify-between gap-4 border-t pt-3">
					<dt class="font-semibold">{m.grandTotal}</dt>
					<dd class="font-heading text-xl font-semibold tabular-nums">
						{formatRupiah(order.total)}
					</dd>
				</div>
			</dl>
		</article>
	</div>
</div>

{#snippet fact(label: string, value: string)}
	<div>
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="font-medium">{value}</dd>
	</div>
{/snippet}

{#snippet sum(label: string, value: string, detail = '')}
	<div class="flex justify-between gap-4">
		<dt class="min-w-0 text-muted-foreground"><DiscountLabel {label} {detail} /></dt>
		<dd class="whitespace-nowrap tabular-nums">{value}</dd>
	</div>
{/snippet}
