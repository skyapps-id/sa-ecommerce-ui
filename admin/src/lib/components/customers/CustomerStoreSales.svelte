<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { isOwing, storeSaleBadge } from '#lib/storesales.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		customerId: string;
	}
	let { customerId }: Props = $props();

	const m = $derived(t());
	const ms = $derived(m.storeSales);
	const LIMIT = 10;
	let page = $state(1);

	const salesQ = createQuery(() => ({
		queryKey: ['store-sales', 'list', { customerId, page }],
		queryFn: () => api.admin.storeSales.list({ customer_id: customerId, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(salesQ.data?.list ?? []);
	const hasMore = $derived(salesQ.data?.pagination.has_more ?? false);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m.customers.storeSalesTitle}</Card.Title>
	</Card.Header>
	<Card.Content>
		{#if salesQ.isPending}
			<div class="space-y-3">
				{#each { length: 3 }, i (i)}<Skeleton class="h-12 w-full" />{/each}
			</div>
		{:else if salesQ.isError}
			<p class="py-6 text-center text-sm text-destructive">{errorMessage(salesQ.error)}</p>
		{:else if rows.length === 0}
			<p class="py-6 text-center text-sm text-muted-foreground">{m.customers.noStoreSales}</p>
		{:else}
			<ul class="divide-y">
				{#each rows as s (s.id)}
					<li class="relative flex items-start justify-between gap-4 py-3 first:pt-0">
						<div class="min-w-0">
							<a
								href="/store-sales/{s.id}"
								class="font-mono text-sm font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{s.number ?? m.stockDocs.draftNumber}
							</a>
							<p class="text-xs text-muted-foreground">
								{formatDate(s.business_date, locale.current)} · {ms.methods[s.payment_method]}
							</p>
						</div>
						<div class="flex shrink-0 flex-col items-end gap-1">
							<Badge variant={isOwing(s) ? 'warning' : storeSaleBadge[s.status]}>
								{isOwing(s) ? ms.owing : ms.status[s.status]}
							</Badge>
							<span class="text-sm font-medium tabular-nums">{formatRupiah(s.total_amount)}</span>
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
