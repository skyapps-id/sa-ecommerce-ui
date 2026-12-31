<script lang="ts">
	import { createInfiniteQuery } from '@tanstack/svelte-query';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { apiIn } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import type { StockTarget } from '#lib/products.js';
	import { docHref } from '#lib/stockdocs.js';
	import { formatCost, formatQty, formatSigned } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		variant: StockTarget | null;
		/** Whose stock; without it the branch chosen at the top. */
		branch?: string;
	}

	let { open = $bindable(), variant, branch }: Props = $props();

	const m = $derived(t());
	const mh = $derived(m.stockHistory);
	const PAGE = 20;

	const history = createInfiniteQuery(() => ({
		queryKey: ['inventory', 'ledger', 'variant', variant?.id, { branch }],
		queryFn: ({ pageParam }) =>
			apiIn(branch).admin.inventory.ledger({
				variant_id: variant!.id,
				page: pageParam,
				limit: PAGE
			}),
		initialPageParam: 1,
		getNextPageParam: (last, _all, page) => (last.pagination.has_more ? page + 1 : undefined),
		enabled: open && !!variant,
		staleTime: 0
	}));

	const rows = $derived(
		(history.data?.pages.flatMap((p) => p.list) ?? []).map((r) => ({
			...r,
			dir: Math.sign(Number(r.qty_base)),
			href: docHref(r.reference_type, r.reference_id, r.reference_number)
		}))
	);
	const stats = $derived(
		variant
			? [
					[mh.onHand, variant.stockOnHand],
					[mh.reserved, variant.stockReserved],
					[mh.available, variant.stockOnHand - variant.stockReserved]
				]
			: []
	);
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-lg">
		<Dialog.Header class="border-b p-5">
			<Dialog.Title class="pr-8">{mh.title}</Dialog.Title>
			<Dialog.Description>
				{variant?.label || m.productForm.variant}{variant?.unitCode ? ` · ${variant.unitCode}` : ''}
			</Dialog.Description>
			{#if stats.length}
				<dl class="mt-3 grid grid-cols-3 gap-2 text-center">
					{#each stats as [label, value] (label)}
						<div class="rounded-lg bg-muted/50 px-2 py-2">
							<dt class="text-xs text-muted-foreground">{label}</dt>
							<dd class="text-lg font-semibold tabular-nums">{formatQty(value, locale.current)}</dd>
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
									r.dir > 0
										? 'bg-success/10 text-success-text'
										: 'bg-destructive/10 text-destructive'
								)}
								aria-hidden="true"
							>
								{#if r.dir > 0}<ArrowUpIcon class="size-4" />{:else}<ArrowDownIcon
										class="size-4"
									/>{/if}
							</span>
							<div class="min-w-0">
								<p class="text-sm font-medium">
									{mh.types[r.movement_type]}
									<span class="font-normal text-muted-foreground">
										· {r.warehouse_name} · {r.branch}
									</span>
								</p>
								<p class="mt-0.5 text-xs wrap-break-word text-muted-foreground">
									<time datetime={r.occurred_at}>
										{formatDateTime(r.occurred_at, locale.current)}
									</time>
									·
									{#if r.href}
										<a
											href={r.href}
											class="font-mono text-foreground underline-offset-2 hover:underline"
										>
											{r.reference_number}
										</a>
									{:else}
										<span class="font-mono">{r.reference_number}</span>
									{/if}
									{#if r.batch_code}· {r.batch_code}{/if}
									{#if r.notes}· {r.notes}{/if}
								</p>
							</div>
							<div class="text-right">
								<p class="text-sm font-semibold tabular-nums">
									{formatSigned(r.qty_base, locale.current)}
								</p>
								<p class="mt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
									{mh.atCost(formatCost(r.unit_cost, locale.current))} · {mh.balance(
										formatQty(r.balance_after, locale.current)
									)}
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
