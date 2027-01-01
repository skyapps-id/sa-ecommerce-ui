<script lang="ts">
	import {
		createMutation,
		createQuery,
		keepPreviousData,
		useQueryClient
	} from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { isPositiveMoney, type ProductStatus, type ProductSummary } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import ImportButton from '#lib/components/ImportButton.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatPriceRange } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { page as appPage } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { soldOn } from '#lib/products.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.products);

	const LIMIT = 20;

	// The filter and the page live in the URL so a reload or the back button keeps them.
	const url = appPage.url.searchParams;
	let searchInput = $state(url.get('q') ?? '');
	let search = $state((url.get('q') ?? '').trim());
	const STATUSES: ProductStatus[] = ['active', 'draft', 'archived'];
	const fromUrl = (url.get('status') ?? '').split(',');
	let status = $state(STATUSES.filter((s) => fromUrl.includes(s)));
	let page = $state(Math.max(1, Math.floor(Number(url.get('page'))) || 1));

	// Debounce typing so every keystroke does not hit the API.
	$effect(() => {
		const value = searchInput.trim();
		const t = setTimeout(() => {
			if (value !== search) {
				search = value;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(t);
	});

	$effect(() => {
		const q = new URLSearchParams();
		if (search) q.set('q', search);
		if (status.length) q.set('status', status.join(','));
		if (page > 1) q.set('page', String(page));
		const next = q.size ? `?${q}` : appPage.url.pathname;
		try {
			replaceState(next, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const listQ = createQuery(() => ({
		queryKey: ['products', 'list', { search, status, page }],
		queryFn: () => api.admin.products.list({ search, status, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	const canManage = $derived(may('product.manage'));
	const columns = $derived(canManage ? 8 : 7);

	// Only rows on screen count as picked, so nothing unseen is changed.
	let ticked = $state<string[]>([]);
	const picked = $derived(rows.filter((p) => ticked.includes(p.id)).map((p) => p.id));

	/** " · Shopee saja"; nothing for the usual case, the website alone. */
	function soldNote(p: ProductSummary): string {
		const on = soldOn(p.shop_only, p.shops.length > 0);
		return on === 'website' ? '' : ` · ${m.shopLinks.badge[on]}`;
	}

	const queryClient = useQueryClient();
	const move = createMutation(() => ({
		mutationFn: ({ ids, shopOnly }: { ids: string[]; shopOnly: boolean }) =>
			api.admin.products.setShopOnly(ids, shopOnly),
		onSuccess: ({ without_link }, { ids, shopOnly }) => {
			queryClient.invalidateQueries({ queryKey: ['products'] });
			// What was skipped stays picked, to see which ones need a link.
			ticked = without_link;
			const moved = ids.length - without_link.length;
			if (moved) toast.success(shopOnly ? mp.movedToShops(moved) : mp.movedToWebsite(moved));
			if (without_link.length) toast.warning(mp.withoutLink(without_link.length));
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<PageHeader title={mp.title} description={mp.description}>
	{#snippet actions()}
		{#if may('product.manage')}
			<ImportButton kind="products" />
			<Button href="/products/new">
				<PlusIcon aria-hidden="true" />
				{mp.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="flex flex-wrap items-center gap-3">
	<div class="relative w-full sm:max-w-sm">
		<label for="product-search" class="sr-only">{mp.searchLabel}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="product-search"
			type="search"
			bind:value={searchInput}
			placeholder={mp.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: mp.status[value] }))}
		label={mp.statusFilter}
		allLabel={m.stockDocs.allStatuses}
		onchange={() => (page = 1)}
		class="w-full sm:w-44"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				{#if canManage}
					<Table.Head class="w-10 p-0">
						<label class="flex size-10 cursor-pointer items-center justify-center">
							<input
								type="checkbox"
								class="size-4 accent-primary"
								aria-label={mp.pickAll}
								disabled={!rows.length}
								checked={rows.length > 0 && picked.length === rows.length}
								indeterminate={picked.length > 0 && picked.length < rows.length}
								onchange={(e) => (ticked = e.currentTarget.checked ? rows.map((p) => p.id) : [])}
							/>
						</label>
					</Table.Head>
				{/if}
				<Table.Head class="w-14"><span class="sr-only">{mp.image}</span></Table.Head>
				<Table.Head>{m.common.name}</Table.Head>
				<Table.Head>{mp.category}</Table.Head>
				<Table.Head class="text-right">{mp.price}</Table.Head>
				<Table.Head class="text-right">{mp.stock}</Table.Head>
				<Table.Head>{m.common.status}</Table.Head>
				<Table.Head>{m.common.updated}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={columns}><Skeleton class="h-10 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={columns} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							{m.common.retry}
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={columns} class="py-10 text-center text-muted-foreground">
						{search || status.length ? mp.noMatch : mp.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as p (p.id)}
					<Table.Row class="relative">
						{#if canManage}
							<!-- Above the link that covers the row. -->
							<Table.Cell class="relative z-10 p-0">
								<label class="flex size-10 cursor-pointer items-center justify-center">
									<input
										type="checkbox"
										class="size-4 accent-primary"
										aria-label={mp.pick(p.name)}
										value={p.id}
										bind:group={ticked}
									/>
								</label>
							</Table.Cell>
						{/if}
						<Table.Cell>
							<div
								class="flex size-10 items-center justify-center overflow-hidden rounded-md bg-muted"
							>
								{#if p.image_url}
									<img
										src={p.image_url}
										alt=""
										class="size-full bg-white object-cover"
										loading="lazy"
									/>
								{:else}
									<ImageIcon class="size-4 text-muted-foreground" aria-hidden="true" />
								{/if}
							</div>
						</Table.Cell>
						<Table.Cell>
							<!-- The link covers the row so the whole row opens the product. -->
							<a
								href="/products/{p.id}"
								class="font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{p.name}
							</a>
							<p class="text-xs text-muted-foreground">
								{mp.variantCount(p.variant_count)}{soldNote(p)}
							</p>
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">{p.category.name}</Table.Cell>
						<Table.Cell class="text-right whitespace-nowrap tabular-nums">
							{isPositiveMoney(p.price_min) ? formatPriceRange(p.price_min, p.price_max) : '-'}
						</Table.Cell>
						<Table.Cell
							class="text-right tabular-nums {p.available === 0 ? 'text-destructive' : ''}"
						>
							{p.available}
						</Table.Cell>
						<Table.Cell>
							{#if p.status === 'active'}
								<Badge variant="success">
									<span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>{mp
										.status.active}
								</Badge>
							{:else}
								<Badge variant="muted">{mp.status[p.status]}</Badge>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">
							{formatDateTime(p.updated_at, locale.current)}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

{#if picked.length}
	<div
		role="region"
		aria-label={mp.picked(picked.length)}
		class="sticky bottom-4 z-20 flex items-center gap-2 rounded-xl border bg-card p-3 shadow-lg max-sm:flex-col max-sm:items-stretch"
	>
		<div class="flex flex-1 items-center justify-between gap-2">
			<p class="font-medium" aria-live="polite">{mp.picked(picked.length)}</p>
			<Button variant="ghost" size="sm" onclick={() => (ticked = [])}>{mp.unpick}</Button>
		</div>
		<div class="flex gap-2 max-sm:*:flex-1">
			<Button
				variant="outline"
				size="sm"
				disabled={move.isPending}
				onclick={() => move.mutate({ ids: picked, shopOnly: false })}
			>
				{mp.toWebsite}
			</Button>
			<Button
				size="sm"
				disabled={move.isPending}
				onclick={() => move.mutate({ ids: picked, shopOnly: true })}
			>
				{mp.toShops}
			</Button>
		</div>
	</div>
{/if}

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
