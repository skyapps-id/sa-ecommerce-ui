<script lang="ts">
	import type { Order } from '@sa-ecommerce/api';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ReceiptText from '@lucide/svelte/icons/receipt-text';
	import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
	import Seo from '#lib/components/Seo.svelte';
	import OrderStatusBadge from '#lib/components/order/OrderStatusBadge.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t().orders);
	const locale = $derived(currentLocale());

	const orders = $derived(data.orders);
</script>

<Seo title={m.listTitle} noindex />

<div class="space-y-6">
	<h1 class="text-xl font-semibold">{m.listTitle}</h1>

	{#if orders.length === 0}
		<div
			class="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-muted/40 px-6 py-14 text-center"
		>
			<span class="grid size-16 place-items-center rounded-full bg-secondary text-primary">
				<ReceiptText class="size-8" aria-hidden="true" />
			</span>
			<p class="mt-1 font-heading text-lg font-medium">{m.empty}</p>
			<p class="max-w-xs text-sm text-muted-foreground">{m.emptyHelp}</p>
			<Button href={href('/search')} class="mt-2">
				<ShoppingBag aria-hidden="true" />{t().cart.startShopping}
			</Button>
		</div>
	{:else}
		<ul class="space-y-3">
			{#each orders as o (o.order_no)}
				{@render card(o)}
			{/each}
		</ul>
		{#if data.hasMore}
			<div class="text-center">
				<Button
					href="?page={data.page + 1}"
					variant="outline"
					data-sveltekit-noscroll
					data-sveltekit-replacestate
				>
					{m.more}
				</Button>
			</div>
		{/if}
	{/if}
</div>

{#snippet card(o: Order)}
	<li>
		<a
			href={href(`/orders/${o.order_no}`)}
			class="block rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
		>
			<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
				<span class="font-semibold">{o.order_no}</span>
				<OrderStatusBadge status={o.status} />
			</div>
			<p class="mt-0.5 text-xs text-muted-foreground">
				{formatDateTime(o.created_at, locale)}
			</p>
			<div class="mt-3 flex items-center gap-3">
				<span class="block size-14 shrink-0 overflow-hidden rounded-md bg-muted">
					{#if o.items[0]?.image_url}
						<img src={o.items[0].image_url} alt="" loading="lazy" class="size-full object-cover" />
					{:else}
						<span class="grid size-full place-items-center">
							<ImageIcon class="size-5 text-muted-foreground/50" aria-hidden="true" />
						</span>
					{/if}
				</span>
				<div class="min-w-0 flex-1 text-sm">
					<p class="line-clamp-1 font-medium">{o.items[0]?.product_name}</p>
					{#if o.items.length > 1}
						<p class="text-muted-foreground">{m.moreItems(o.items.length - 1)}</p>
					{/if}
				</div>
				<div class="text-right">
					<p class="text-xs text-muted-foreground">{m.total}</p>
					<p class="font-semibold tabular-nums">{formatRupiah(o.total)}</p>
				</div>
				<ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
			</div>
		</a>
	</li>
{/snippet}
