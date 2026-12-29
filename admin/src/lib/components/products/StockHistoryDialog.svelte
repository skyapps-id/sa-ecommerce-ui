<script lang="ts">
	import { createInfiniteQuery } from '@tanstack/svelte-query';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { api } from '#lib/api.js';
	import { formatDateTime } from '#lib/format.js';
	import type { StockTarget } from '#lib/products.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		open: boolean;
		variant: StockTarget | null;
	}

	let { open = $bindable(), variant }: Props = $props();

	const m = $derived(t());
	const mh = $derived(m.stockHistory);
	const PAGE = 20;

	const history = createInfiniteQuery(() => ({
		// Under 'products', so a stock adjustment refreshes it too.
		queryKey: ['products', 'stock-movements', variant?.id],
		queryFn: ({ pageParam }) =>
			api.admin.products.stockMovements(variant!.id, { page: pageParam, limit: PAGE }),
		initialPageParam: 1,
		getNextPageParam: (last, _all, page) => (last.pagination.has_more ? page + 1 : undefined),
		enabled: open && !!variant,
		staleTime: 0
	}));

	const rows = $derived(history.data?.pages.flatMap((p) => p.list) ?? []);
	const current = $derived(history.data?.pages[0]?.variant);

	const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-lg">
		<Dialog.Header class="border-b p-5">
			<Dialog.Title class="pr-8">{mh.title}</Dialog.Title>
			<Dialog.Description>
				{variant?.label || m.productForm.variant}{current ? ` · ${current.sku}` : ''}
			</Dialog.Description>
			{#if current}
				<dl class="mt-3 grid grid-cols-3 gap-2 text-center">
					{#each [[mh.onHand, current.stock_on_hand], [mh.reserved, current.stock_reserved], [mh.available, current.stock_on_hand - current.stock_reserved]] as [label, value] (label)}
						<div class="rounded-lg bg-muted/50 px-2 py-2">
							<dt class="text-xs text-muted-foreground">{label}</dt>
							<dd class="text-lg font-semibold tabular-nums">{value}</dd>
						</div>
					{/each}
				</dl>
			{/if}
		</Dialog.Header>

		<div class="min-h-0 flex-1 overflow-y-auto">
			{#if history.isPending}
				<div class="space-y-3 p-5" aria-hidden="true">
					{#each [0, 1, 2, 3] as i (i)}
						<Skeleton class="h-11 w-full" />
					{/each}
				</div>
			{:else if history.isError}
				<p class="p-5 text-sm text-destructive">{mh.failed}</p>
			{:else if rows.length === 0}
				<p class="p-8 text-center text-sm text-muted-foreground">{mh.empty}</p>
			{:else}
				<ol class="divide-y">
					{#each rows as r (r.id)}
						<li class="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-3 px-5 py-3">
							<span
								class={cn(
									'mt-0.5 grid size-8 place-items-center rounded-full',
									r.delta_on_hand > 0 && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
									r.delta_on_hand < 0 && 'bg-destructive/10 text-destructive',
									r.delta_on_hand === 0 && 'bg-muted text-muted-foreground'
								)}
								aria-hidden="true"
							>
								{#if r.delta_on_hand > 0}
									<ArrowUpIcon class="size-4" />
								{:else if r.delta_on_hand < 0}
									<ArrowDownIcon class="size-4" />
								{:else}
									<span class="size-1.5 rounded-full bg-current"></span>
								{/if}
							</span>
							<div class="min-w-0">
								<p class="text-sm font-medium">{mh.reasons[r.reason] ?? r.reason}</p>
								<p class="mt-0.5 text-xs break-words text-muted-foreground">
									<time datetime={r.created_at}>
										{formatDateTime(r.created_at, locale.current)}
									</time>
									{#if r.ref_type === 'order' && r.note}
										·
										<span class="sr-only">{mh.order('')}</span>
										<a
											href="/orders/{encodeURIComponent(r.note)}"
											class="font-mono whitespace-nowrap text-foreground underline-offset-2 hover:underline"
										>
											{r.note}
										</a>
									{:else if r.note}
										· {r.note}
									{/if}
								</p>
							</div>
							<div class="text-right">
								<p
									class={cn(
										'text-sm font-semibold tabular-nums',
										r.delta_on_hand === 0 && 'font-normal text-muted-foreground'
									)}
								>
									{#if r.delta_on_hand !== 0}
										{signed(r.delta_on_hand)}
									{:else}
										{mh.reservedDelta(signed(r.delta_reserved))}
									{/if}
								</p>
								<p class="mt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
									{mh.after(r.on_hand_after, r.reserved_after)}
								</p>
							</div>
						</li>
					{/each}
				</ol>
				{#if history.hasNextPage}
					<div class="border-t p-3 text-center">
						<Button
							variant="ghost"
							size="sm"
							disabled={history.isFetchingNextPage}
							onclick={() => history.fetchNextPage()}
						>
							{history.isFetchingNextPage ? mh.loading : mh.more}
						</Button>
					</div>
				{/if}
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
