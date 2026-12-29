<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { StockReason } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import StockTabs from '#lib/components/stock/StockTabs.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatDateTime } from '#lib/format.js';
	import { nativeSelect, signed } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	const m = $derived(t());
	const mi = $derived(m.inventory);
	const mh = $derived(m.stockHistory);

	const LIMIT = 30;
	const COLS = 5;
	const REASONS: StockReason[] = [
		'adjustment',
		'initial',
		'order_reserve',
		'order_commit',
		'order_release',
		'order_restock'
	];

	let searchInput = $state('');
	let search = $state('');
	let reason = $state<StockReason | ''>('');
	let page = $state(1);

	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => {
			if (value !== search) {
				search = value;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const listQ = createQuery(() => ({
		queryKey: ['products', 'stock-ledger', { search, reason, page }],
		queryFn: () =>
			api.admin.inventory.movements({
				search: search || undefined,
				reason: reason || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
</script>

<PageHeader title={mi.title} description={mi.description} />

<StockTabs />

<div class="flex flex-wrap items-center gap-3">
	<div class="relative w-full sm:max-w-sm">
		<label for="ledger-search" class="sr-only">{mi.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="ledger-search"
			type="search"
			bind:value={searchInput}
			placeholder={mi.ledgerSearchPlaceholder}
			class="pl-8"
		/>
	</div>
	<label for="ledger-reason" class="sr-only">{mi.reasonLabel}</label>
	<select
		id="ledger-reason"
		bind:value={reason}
		onchange={() => (page = 1)}
		class={cn(nativeSelect, 'max-sm:w-full')}
	>
		<option value="">{mi.allReasons}</option>
		{#each REASONS as r (r)}
			<option value={r}>{mh.reasons[r]}</option>
		{/each}
	</select>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="hidden md:table-cell">{mi.time}</Table.Head>
				<Table.Head>{mi.product}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mi.kind}</Table.Head>
				<Table.Head class="text-right">{mi.change}</Table.Head>
				<Table.Head class="hidden text-right lg:table-cell">{mi.after}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 8 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							{m.common.retry}
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{search || reason ? mi.ledgerNoMatch : mi.ledgerNone}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as r (r.id)}
					<Table.Row>
						<Table.Cell class="hidden whitespace-nowrap text-muted-foreground md:table-cell">
							<time datetime={r.created_at}>{formatDateTime(r.created_at, locale.current)}</time>
						</Table.Cell>
						<Table.Cell class="max-w-0 min-w-44 whitespace-normal md:max-w-none">
							<a href="/products/{r.product_id}" class="font-medium hover:underline">
								{r.product_name}
							</a>
							<p class="mt-0.5 text-xs text-muted-foreground">
								{#if r.variant_label}
									<span class="text-foreground/80">{r.variant_label}</span>
									<span aria-hidden="true">·</span>
								{/if}
								<span class="font-mono">{r.sku}</span>
							</p>
							<!-- Narrow screens: the type and time sit under the product. -->
							<p class="mt-1 text-xs text-muted-foreground sm:hidden">
								{mh.reasons[r.reason] ?? r.reason}
								{#if r.ref_type === 'order' && r.note}
									·
									<a
										href="/orders/{encodeURIComponent(r.note)}"
										class="font-mono whitespace-nowrap text-foreground"
									>
										{r.note}
									</a>
								{/if}
							</p>
							<p class="mt-0.5 text-xs text-muted-foreground md:hidden">
								{formatDateTime(r.created_at, locale.current)}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal sm:table-cell">
							<span class="flex items-center gap-2">
								<span
									class={cn(
										'grid size-6 shrink-0 place-items-center rounded-full',
										r.delta_on_hand > 0 && 'bg-success/10 text-success-text',
										r.delta_on_hand < 0 && 'bg-destructive/10 text-destructive',
										r.delta_on_hand === 0 && 'bg-muted text-muted-foreground'
									)}
									aria-hidden="true"
								>
									{#if r.delta_on_hand > 0}
										<ArrowUpIcon class="size-3.5" />
									{:else if r.delta_on_hand < 0}
										<ArrowDownIcon class="size-3.5" />
									{:else}
										<span class="size-1.5 rounded-full bg-current"></span>
									{/if}
								</span>
								{mh.reasons[r.reason] ?? r.reason}
							</span>
							{#if r.ref_type === 'order' && r.note}
								<a
									href="/orders/{encodeURIComponent(r.note)}"
									class="mt-0.5 ml-8 block font-mono text-xs text-muted-foreground hover:text-foreground hover:underline"
								>
									{r.note}
								</a>
							{:else if r.note}
								<p class="mt-0.5 ml-8 text-xs break-words text-muted-foreground">{r.note}</p>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-right">
							<p
								class={cn(
									'font-semibold whitespace-nowrap tabular-nums',
									r.delta_on_hand === 0 && 'font-normal text-muted-foreground'
								)}
							>
								{r.delta_on_hand !== 0
									? signed(r.delta_on_hand)
									: mh.reservedDelta(signed(r.delta_reserved))}
							</p>
							<p
								class="mt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums lg:hidden"
							>
								{mh.after(r.on_hand_after, r.reserved_after)}
							</p>
						</Table.Cell>
						<Table.Cell
							class="hidden text-right whitespace-nowrap text-muted-foreground tabular-nums lg:table-cell"
						>
							{mh.after(r.on_hand_after, r.reserved_after)}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<nav aria-label={m.common.pagination} class="flex items-center justify-end gap-2">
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
