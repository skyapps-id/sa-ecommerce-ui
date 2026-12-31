<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { itemsSummary, statusVariant } from '#lib/orders.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		customerId: string;
	}
	let { customerId }: Props = $props();

	const m = $derived(t());
	const LIMIT = 10;
	let page = $state(1);

	const ordersQ = createQuery(() => ({
		queryKey: ['orders', 'list', { customerId, page }],
		queryFn: () => api.admin.orders.list({ customer_id: customerId, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(ordersQ.data?.list ?? []);
	const hasMore = $derived(ordersQ.data?.pagination.has_more ?? false);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m.customers.ordersTitle}</Card.Title>
	</Card.Header>
	<Card.Content>
		{#if ordersQ.isPending}
			<div class="space-y-3">
				{#each { length: 3 }, i (i)}<Skeleton class="h-12 w-full" />{/each}
			</div>
		{:else if ordersQ.isError}
			<p class="py-6 text-center text-sm text-destructive">{errorMessage(ordersQ.error)}</p>
		{:else if rows.length === 0}
			<p class="py-6 text-center text-sm text-muted-foreground">{m.customers.noOrders}</p>
		{:else}
			<ul class="divide-y">
				{#each rows as o (o.order_no)}
					<li class="relative flex items-start justify-between gap-4 py-3 first:pt-0">
						<div class="min-w-0">
							<a
								href="/orders/{o.order_no}"
								class="font-mono text-sm font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{o.order_no}
							</a>
							<p class="truncate text-sm">{itemsSummary(o, m.orders.more)}</p>
							<p class="text-xs text-muted-foreground">
								{formatDateTime(o.created_at, locale.current)}
							</p>
						</div>
						<div class="flex shrink-0 flex-col items-end gap-1">
							<Badge variant={statusVariant(o.status)}>
								{(o.is_pickup &&
									m.orders.pickupStatus[o.status as keyof typeof m.orders.pickupStatus]) ||
									m.orders.status[o.status]}
							</Badge>
							<span class="text-sm font-medium tabular-nums">{formatRupiah(o.total)}</span>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
		{#if page > 1 || hasMore}
			<nav
				aria-label={m.common.pagination}
				class="flex items-center justify-end gap-2 border-t pt-3 text-sm"
			>
				<span class="text-muted-foreground">{m.common.page(page)}</span>
				<Button
					variant="outline"
					size="icon-sm"
					disabled={page === 1}
					onclick={() => (page -= 1)}
					aria-label={m.common.previousPage}
				>
					<ChevronLeftIcon aria-hidden="true" />
				</Button>
				<Button
					variant="outline"
					size="icon-sm"
					disabled={!hasMore}
					onclick={() => (page += 1)}
					aria-label={m.common.nextPage}
				>
					<ChevronRightIcon aria-hidden="true" />
				</Button>
			</nav>
		{/if}
	</Card.Content>
</Card.Root>
