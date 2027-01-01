<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { StockRow } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatCost, formatQty, nativeSelect, stockName } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		/** Shows the stock of this warehouse. */
		warehouseId?: string;
		/** What was paid last; not for a screen a customer may see. */
		cost?: boolean;
		onpick: (row: StockRow) => void;
	}

	let { open = $bindable(), warehouseId = '', cost = true, onpick }: Props = $props();
	const m = $derived(t());
	const md = $derived(m.stockDocs);
	const LIMIT = 20;

	let input = $state('');
	let search = $state('');
	let categoryId = $state('');
	let page = $state(1);
	let active = $state(0);
	let picked = false;

	$effect(() => {
		const v = input.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 250);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (open) {
			input = search = '';
			page = 1;
			active = 0;
			picked = false;
		}
	});

	const categoriesQ = createQuery(() => ({
		queryKey: ['categories', 'options'],
		queryFn: () => api.admin.categories.list({ limit: 100 }),
		enabled: open
	}));
	const listQ = createQuery(() => ({
		queryKey: ['inventory', 'browser', { search, categoryId, warehouseId, page }],
		queryFn: () =>
			api.admin.inventory.stock({
				search: search || undefined,
				category_id: categoryId || undefined,
				warehouse_id: warehouseId || undefined,
				page,
				limit: LIMIT
			}),
		enabled: open,
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	// The rows still answer the previous search or page: Enter would add the wrong item.
	const stale = $derived(listQ.isPlaceholderData || input.trim() !== search);
	$effect(() => {
		void rows;
		active = 0;
	});

	let body = $state<HTMLTableSectionElement>();
	$effect(() => {
		body?.children[active]?.scrollIntoView({ block: 'nearest' });
	});

	function pick(row: StockRow) {
		picked = true;
		open = false;
		onpick(row);
	}

	function turn(by: number) {
		if (stale || (by > 0 ? !hasMore : page === 1)) return;
		page += by;
	}

	function keydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') active = Math.min(active + 1, rows.length - 1);
		else if (e.key === 'ArrowUp') active = Math.max(active - 1, 0);
		else if (e.key === 'PageDown') turn(1);
		else if (e.key === 'PageUp') turn(-1);
		else if (e.key === 'Enter') {
			if (!stale && rows[active]) pick(rows[active]);
		} else return;
		e.preventDefault();
	}
</script>

{#snippet key(label: string)}
	<kbd class="rounded border bg-muted/50 px-1.5 py-0.5 font-sans text-[11px]">{label}</kbd>
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[92dvh] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-4 sm:max-w-4xl"
		onCloseAutoFocus={(e) => {
			// After a pick the form moves the cursor to the quantity.
			if (picked) e.preventDefault();
		}}
	>
		<Dialog.Header>
			<Dialog.Title>{md.browseTitle}</Dialog.Title>
			<Dialog.Description>{md.browseHint}</Dialog.Description>
		</Dialog.Header>
		<div class="grid gap-2 sm:grid-cols-[1fr_14rem]">
			<div class="relative">
				<SearchIcon
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					bind:value={input}
					placeholder={md.browseSearch}
					aria-label={md.browseSearch}
					class="pl-9"
					onkeydown={keydown}
				/>
			</div>
			<select
				bind:value={categoryId}
				onchange={() => (page = 1)}
				aria-label={md.browseCategory}
				class={cn(nativeSelect, 'w-full')}
			>
				<option value="">{md.browseCategory}</option>
				{#each categoriesQ.data?.list ?? [] as c (c.id)}<option value={c.id}>
						{c.name}
					</option>{/each}
			</select>
		</div>
		<div class="h-104 max-h-full overflow-auto rounded-lg border">
			<table class="w-full text-sm">
				<thead class="sticky top-0 z-10 bg-popover text-left text-muted-foreground">
					<tr class="border-b">
						<th class="px-3 py-2 font-medium">{md.browseCode}</th>
						<th class="px-3 py-2 font-medium">{md.product}</th>
						<th class="hidden px-3 py-2 font-medium sm:table-cell">{m.purchasing.unit}</th>
						<th class="hidden px-3 py-2 text-right font-medium md:table-cell">{md.browseStock}</th>
						{#if cost}
							<th class="px-3 py-2 text-right font-medium">{md.browseLastCost}</th>
						{/if}
						<th class={cn('px-3 py-2 text-right font-medium', cost && 'hidden sm:table-cell')}>
							{m.purchasing.sellPrice}
						</th>
					</tr>
				</thead>
				<tbody bind:this={body} class={cn(stale && 'opacity-60')}>
					{#each rows as r, i (r.variant_id)}
						<tr
							class={cn(
								'cursor-pointer border-b last:border-b-0',
								i === active
									? 'bg-primary/10 shadow-[inset_3px_0_0_var(--primary)]'
									: 'hover:bg-accent/60'
							)}
							aria-selected={i === active}
							onclick={() => pick(r)}
						>
							<td class="px-3 py-2 font-mono text-xs">
								<span class="block">{r.sku}</span>
								{#if r.barcode}<span class="block text-muted-foreground">{r.barcode}</span>{/if}
							</td>
							<td class="px-3 py-2 font-medium">{stockName(r.product_name, r.variant_label)}</td>
							<td class="hidden px-3 py-2 text-muted-foreground sm:table-cell">
								{[r.unit_code, ...r.other_units].join(' / ')}
							</td>
							<td class="hidden px-3 py-2 text-right tabular-nums md:table-cell">
								{formatQty(r.on_hand, locale.current)}
							</td>
							{#if cost}
								<td class="px-3 py-2 text-right whitespace-nowrap tabular-nums">
									{r.last_purchase_cost ? formatCost(r.last_purchase_cost, locale.current) : '-'}
								</td>
							{/if}
							<td
								class={cn(
									'px-3 py-2 text-right whitespace-nowrap tabular-nums',
									cost && 'hidden sm:table-cell'
								)}
							>
								{formatRupiah(r.price)}
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="6" class="px-3 py-10 text-center text-muted-foreground">
								{listQ.isPending ? '…' : listQ.isError ? errorMessage(listQ.error) : md.pickerEmpty}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="hidden items-center gap-3 text-xs text-muted-foreground md:flex">
				<span>{@render key('↑')} {@render key('↓')} {md.keySelect}</span>
				<span>{@render key('Enter')} {md.keyAdd}</span>
				<span>{@render key('PgUp')} {@render key('PgDn')} {md.keyPage}</span>
				<span>{@render key('Esc')} {md.keyClose}</span>
			</div>
			<div class="ml-auto flex items-center gap-2">
				<Button
					variant="outline"
					size="icon-sm"
					disabled={page === 1}
					onclick={() => turn(-1)}
					aria-label={m.common.previousPage}
				>
					<ChevronLeftIcon aria-hidden="true" />
				</Button>
				<span class="text-sm text-muted-foreground">{m.common.page(page)}</span>
				<Button
					variant="outline"
					size="icon-sm"
					disabled={!hasMore}
					onclick={() => turn(1)}
					aria-label={m.common.nextPage}
				>
					<ChevronRightIcon aria-hidden="true" />
				</Button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
