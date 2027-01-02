<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ImageIcon from '@lucide/svelte/icons/image';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { MarketplaceListing } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import TableState from '#lib/components/layout/TableState.svelte';
	import MapDialog from '#lib/components/marketplace/MapDialog.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { formatQty, nativeSelect } from '#lib/stock.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.marketplace.products);
	const queryClient = useQueryClient();
	const LIMIT = 20;
	const COLS = 5;

	const asked = appPage.url.searchParams;
	let searchInput = $state(asked.get('search') ?? '');
	let search = $state(asked.get('search') ?? '');
	let mapped = $state<'' | 'true' | 'false'>(asked.get('mapped') === 'false' ? 'false' : '');
	let shopId = $state(asked.get('shop') ?? '');
	let page = $state(1);

	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const shopsQ = createQuery(() => ({
		queryKey: ['marketplace', 'shops'],
		queryFn: () => api.admin.marketplace.shops()
	}));
	const shops = $derived(shopsQ.data ?? []);

	const listQ = createQuery(() => ({
		queryKey: ['marketplace', 'listings', { search, mapped, shopId, page }],
		queryFn: () =>
			api.admin.marketplace.listings({
				search: search || undefined,
				mapped: mapped ? mapped === 'true' : undefined,
				shop_id: shopId || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.items ?? []);
	const unmapped = $derived(listQ.data?.unmapped ?? 0);
	const empty = $derived(
		mapped === 'false' && !search ? mp.allDone : search || mapped || shopId ? mp.noMatch : mp.empty
	);
	const TABS = $derived([
		{ value: '' as const, label: mp.all },
		{ value: 'false' as const, label: unmapped ? `${mp.unmapped} (${unmapped})` : mp.unmapped },
		{ value: 'true' as const, label: mp.mapped }
	]);

	let mapOpen = $state(false);
	let mapping = $state.raw<MarketplaceListing | undefined>();
	function map(l: MarketplaceListing) {
		mapping = l;
		mapOpen = true;
	}
	function changed() {
		// Waiting orders go on, and take stock.
		for (const key of ['marketplace', 'inventory']) {
			void queryClient.invalidateQueries({ queryKey: [key] });
		}
	}
</script>

<div class="flex flex-wrap items-center gap-3">
	<div class="relative min-w-0 flex-1 basis-64">
		<label for="listing-search" class="sr-only">{mp.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="listing-search"
			type="search"
			bind:value={searchInput}
			placeholder={mp.search}
			class="pl-8"
		/>
	</div>
	{#if shops.length > 1}
		<Label for="listing-shop" class="sr-only">{mp.shop}</Label>
		<select
			id="listing-shop"
			bind:value={shopId}
			onchange={() => (page = 1)}
			class="{nativeSelect} max-sm:w-full sm:w-52"
		>
			<option value="">{mp.allShops}</option>
			{#each shops as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
		</select>
	{/if}
	<div
		role="group"
		aria-label={mp.product}
		class="flex max-w-full overflow-x-auto rounded-md border p-0.5 max-sm:w-full"
	>
		{#each TABS as tab (tab.value)}
			<button
				type="button"
				aria-pressed={mapped === tab.value}
				onclick={() => {
					mapped = tab.value;
					page = 1;
				}}
				class={cn(
					'h-8 flex-1 rounded-sm px-2 text-sm whitespace-nowrap transition-colors sm:px-3',
					mapped === tab.value
						? 'bg-primary text-primary-foreground'
						: 'text-muted-foreground hover:text-foreground'
				)}
			>
				{tab.label}
			</button>
		{/each}
	</div>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mp.listing}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mp.product}</Table.Head>
				<Table.Head class="hidden text-right lg:table-cell">{mp.price}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mp.stock}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length}
				{#each rows as l (l.id)}{@render row(l)}{/each}
			{:else}
				<TableState cols={COLS} pending={listQ.isPending} error={listQ.error} {empty} />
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
		disabled={!listQ.data?.has_more}
		onclick={() => (page += 1)}
		aria-label={m.common.nextPage}
	>
		<ChevronRightIcon aria-hidden="true" />
	</Button>
</nav>

{#snippet pair(l: MarketplaceListing)}
	{#if l.variant_id}
		{#if canOpen('/products')}
			<a href="/products/{l.product_id}" class="hover:underline">{l.product}</a>
		{:else}{l.product}{/if}
		<p class="font-mono text-xs text-muted-foreground">{l.variant_sku}</p>
	{:else}
		<Badge variant="warning">{mp.unmapped}</Badge>
	{/if}
	{#if l.waiting}
		<p class="mt-0.5 text-xs text-warning-text">{mp.waiting(l.waiting)}</p>
	{/if}
{/snippet}

{#snippet stock(l: MarketplaceListing)}
	{#if l.variant_id}
		<span>{mp.ours} <span class="font-medium">{formatQty(l.available, locale.current)}</span></span>
	{/if}
	<span class="text-muted-foreground">
		{mp.theirs}
		{l.stock === null ? '-' : formatQty(l.stock, locale.current)}
	</span>
	{#if l.stock_error}
		<span class="text-destructive" title={l.stock_error}>{mp.stockFailed}</span>
	{/if}
{/snippet}

{#snippet row(l: MarketplaceListing)}
	<Table.Row>
		<Table.Cell class="align-top whitespace-normal">
			<div class="flex items-start gap-3">
				{#if l.image_url}
					<img
						src={l.image_url}
						alt=""
						loading="lazy"
						class="size-10 shrink-0 rounded-md border object-cover"
					/>
				{:else}
					<span
						class="grid size-10 shrink-0 place-items-center rounded-md border bg-muted text-muted-foreground"
					>
						<ImageIcon class="size-4" aria-hidden="true" />
					</span>
				{/if}
				<div class="min-w-0">
					<p class="font-medium wrap-anywhere">
						{l.name}{l.variation ? ` · ${l.variation}` : ''}
						{#if l.status !== 'active'}
							<Badge variant="muted" class="ml-1">{mp.states[l.status]}</Badge>
						{/if}
					</p>
					<p class="text-xs text-muted-foreground">
						{#if l.sku}<span class="font-mono">{l.sku}</span>{:else}{mp.noSku}{/if}{shops.length > 1
							? ` · ${l.shop}`
							: ''}
					</p>
					<div class="mt-1.5 md:hidden">{@render pair(l)}</div>
					<p class="mt-1 flex flex-wrap gap-x-3 text-xs tabular-nums sm:hidden">
						{@render stock(l)}
					</p>
				</div>
			</div>
		</Table.Cell>
		<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
			{@render pair(l)}
		</Table.Cell>
		<Table.Cell class="hidden text-right align-top tabular-nums lg:table-cell">
			{formatRupiah(l.price)}
		</Table.Cell>
		<Table.Cell class="hidden text-right align-top sm:table-cell">
			<div class="flex flex-col text-xs tabular-nums">{@render stock(l)}</div>
		</Table.Cell>
		<Table.Cell class="text-right align-top">
			{#if may('marketplace.manage')}
				<Button
					variant={l.variant_id ? 'outline' : 'default'}
					size="sm"
					aria-label="{l.variant_id ? mp.change : mp.map} {l.name} {l.variation}"
					onclick={() => map(l)}
				>
					{l.variant_id ? mp.change : mp.map}
				</Button>
			{/if}
		</Table.Cell>
	</Table.Row>
{/snippet}

<MapDialog
	bind:open={mapOpen}
	listing={mapping}
	warehouseId={shops.find((s) => s.id === mapping?.shop_id)?.warehouse_id}
	ondone={changed}
/>
