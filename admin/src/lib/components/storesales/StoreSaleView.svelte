<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PrinterIcon from '@lucide/svelte/icons/printer';
	import type { StoreSale } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ReasonDialog from '#lib/components/finance/ReasonDialog.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import ViewCell from '#lib/components/stock/ViewCell.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import ReturnDialog from './ReturnDialog.svelte';
	import StoreSaleTotals from './StoreSaleTotals.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate, formatQty, stockName } from '#lib/stock.js';
	import { storeSaleBadge } from '#lib/storesales.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	let { sale }: { sale: StoreSale } = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.storeSales);
	const GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_5rem_5rem_8rem_7rem_8rem] md:gap-2';

	let voidOpen = $state(false);
	let returnOpen = $state(false);
	const posted = $derived(sale.status === 'posted');
	const someLeft = $derived(sale.lines.some((l) => Number(l.returned_qty) < Number(l.qty)));
	const discountText = (kind: string, value: string) =>
		!Number(value)
			? ''
			: kind === 'percent'
				? `${formatQty(value, locale.current)}%`
				: formatRupiah(value);

	function changed(next: StoreSale, message: string) {
		queryClient.setQueryData(['store-sales', 'detail', next.id], next);
		void queryClient.invalidateQueries({ queryKey: ['store-sales', 'list'] });
		void queryClient.invalidateQueries({ queryKey: ['store-sales', 'items'] });
		for (const key of ['inventory', 'products', 'cash', 'reports']) {
			void queryClient.invalidateQueries({ queryKey: [key] });
		}
		toast.success(message);
	}

	const lineOf = (id: string) => sale.lines.find((l) => l.id === id);
</script>

<PageHeader
	title={ms.title1(sale.number ?? m.stockDocs.draftNumber)}
	back={{ href: '/store-sales', label: ms.back }}
>
	{#snippet actions()}
		{#if posted}
			<Button variant="outline" href="/store-sales/{sale.id}/print">
				<PrinterIcon aria-hidden="true" />{ms.print}
			</Button>
			{#if may('store_sale.manage')}
				<Button href="/store-sales/new?branch={sale.branch_id}">
					<PlusIcon aria-hidden="true" />{ms.another}
				</Button>
			{/if}
		{/if}
	{/snippet}
</PageHeader>

<div class="space-y-4">
	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={ms.buyer}>
		<div class="mb-3">
			<Badge variant={storeSaleBadge[sale.status]}>{ms.status[sale.status]}</Badge>
		</div>
		<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
			<ViewField label={m.branches.branch} value={sale.branch} />
			<ViewField label={ms.warehouse} value={sale.warehouse} />
			<ViewField label={ms.date} value={formatDate(sale.business_date, locale.current)} />
			<ViewField
				label={ms.payment}
				value="{ms.methods[sale.payment_method]} · {sale.cash_account}"
			/>
			<ViewField label={ms.buyerName} value={sale.buyer_name} />
			<ViewField label={ms.buyerPhone} value={sale.buyer_phone} />
			<ViewField label={ms.notes} value={sale.notes} wrapClass="sm:col-span-2" />
		</dl>
		<p class="mt-3 text-xs text-muted-foreground">
			{ms.createdBy}: {sale.created_name}{sale.posted_at
				? ` · ${ms.postedBy(sale.posted_name, formatDateTime(sale.posted_at, locale.current))}`
				: ''}
		</p>
		{#if sale.voided_at}
			<p class="mt-1 text-xs text-destructive">
				{ms.voidedBy(sale.voided_name, formatDateTime(sale.voided_at, locale.current))} · {sale.void_reason}
			</p>
		{/if}
	</section>

	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={ms.lines}>
		<div class="rounded-lg border">
			<div
				class={cn('hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground', GRID)}
				aria-hidden="true"
			>
				<span>{ms.item}</span>
				<span class="text-right">{ms.qty}</span>
				<span>{ms.unit}</span>
				<span class="text-right">{ms.price}</span>
				<span class="text-right">{ms.lineDiscount}</span>
				<span class="text-right">{ms.amount}</span>
			</div>
			<ul>
				{#each sale.lines as l (l.id)}
					{const name = $derived(stockName(l.item.product_name, l.item.variant_label))}
					{const href = $derived(`/products/${l.item.product_id}`)}
					<li class={cn('grid gap-1 border-b px-3 py-2.5 text-sm last:border-b-0', GRID)}>
						<div class="min-w-0">
							{#if canOpen(href)}
								<a {href} class="font-medium hover:underline">{name}</a>
							{:else}
								<span class="font-medium">{name}</span>
							{/if}
							<p class="font-mono text-xs text-muted-foreground">{l.item.sku}</p>
							{#if Number(l.returned_qty)}
								<p class="text-xs text-warning-text">
									{ms.returnedN(`${formatQty(l.returned_qty, locale.current)} ${l.item.unit_code}`)}
								</p>
							{/if}
						</div>
						<ViewCell label={ms.qty}>{formatQty(l.qty, locale.current)}</ViewCell>
						<ViewCell label={ms.unit} left>{l.item.unit_code}</ViewCell>
						<ViewCell label={ms.price}>{formatRupiah(l.unit_price)}</ViewCell>
						<ViewCell label={ms.lineDiscount}>
							{discountText(l.discount_kind, l.discount_value) || '-'}
						</ViewCell>
						<ViewCell label={ms.amount} class="font-medium">{formatRupiah(l.net_amount)}</ViewCell>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<div class="flex flex-col gap-4 md:flex-row md:items-start">
		{#if sale.returns.length}
			<section
				class="min-w-0 flex-1 rounded-xl border bg-card p-4 shadow-xs"
				aria-labelledby="returns-title"
			>
				<h2 id="returns-title" class="font-semibold">{ms.returns}</h2>
				<ul class="mt-2 divide-y text-sm">
					{#each sale.returns as r (r.id)}
						<li class="py-2.5">
							<div class="flex items-baseline justify-between gap-3">
								<span class="font-mono font-medium">{r.number}</span>
								<span class="tabular-nums">−{formatRupiah(r.total_amount)}</span>
							</div>
							<p class="text-xs text-muted-foreground">
								{formatDate(r.business_date, locale.current)} · {r.cash_account} · {r.created_name}
							</p>
							<ul class="mt-1 text-xs">
								{#each r.lines as rl (rl.line_id)}
									{const l = $derived(lineOf(rl.line_id))}
									<li>
										{formatQty(rl.qty, locale.current)}
										{l?.item.unit_code}
										{l ? stockName(l.item.product_name, l.item.variant_label) : ''}
										{#if !rl.restock}
											<span class="text-warning-text">({ms.writtenOff})</span>
										{/if}
									</li>
								{/each}
							</ul>
							<p class="mt-1 text-xs text-muted-foreground">{r.reason}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#snippet buttons()}
			{#if !sale.returns.length}
				<Button
					variant="ghost"
					class="text-destructive hover:text-destructive"
					onclick={() => (voidOpen = true)}
				>
					{ms.void}
				</Button>
			{/if}
			<Button variant="outline" disabled={!someLeft} onclick={() => (returnOpen = true)}>
				{ms.makeReturn}
			</Button>
		{/snippet}
		<div class="ml-auto w-full md:w-md md:max-w-[50%]">
			<DocSummary actions={posted && may('store_sale.void') ? buttons : undefined}>
				<StoreSaleTotals {sale} />
			</DocSummary>
		</div>
	</div>
</div>

<ReasonDialog
	bind:open={voidOpen}
	title={ms.voidTitle}
	body={ms.voidBody}
	action={ms.void}
	onconfirm={async (reason) => changed(await api.admin.storeSales.void(sale.id, reason), ms.voided)}
/>
<ReturnDialog bind:open={returnOpen} {sale} ondone={(s) => changed(s, ms.returnDone)} />
