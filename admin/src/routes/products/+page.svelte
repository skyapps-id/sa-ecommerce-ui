<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { isPositiveMoney, type ProductStatus } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatDateTime, formatPriceRange } from '#lib/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { page as appPage } from '$app/state';

	const m = $derived(t());
	const mp = $derived(m.products);

	const LIMIT = 20;

	let searchInput = $state('');
	let search = $state('');
	// ?status= opens the list filtered, e.g. from the dashboard.
	const STATUSES: ProductStatus[] = ['draft', 'active', 'archived'];
	const fromUrl = appPage.url.searchParams.get('status') as ProductStatus | null;
	let status = $state<ProductStatus | ''>(fromUrl && STATUSES.includes(fromUrl) ? fromUrl : '');
	let page = $state(1);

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

	const listQ = createQuery(() => ({
		queryKey: ['products', 'list', { search, status, page }],
		queryFn: () =>
			api.admin.products.list({ search, status: status || undefined, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	const statusFilters = $derived<{ value: ProductStatus | ''; label: string }[]>([
		{ value: '', label: m.common.all },
		{ value: 'active', label: mp.status.active },
		{ value: 'draft', label: mp.status.draft },
		{ value: 'archived', label: mp.status.archived }
	]);
</script>

<PageHeader title={mp.title} description={mp.description}>
	{#snippet actions()}
		<Button href="/products/new">
			<PlusIcon aria-hidden="true" />
			{mp.add}
		</Button>
	{/snippet}
</PageHeader>

<div class="flex flex-wrap items-center gap-3">
	<div class="relative w-full max-w-sm">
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
	<div class="flex gap-1" role="radiogroup" aria-label={mp.statusFilter}>
		{#each statusFilters as f (f.value)}
			<Button
				variant={status === f.value ? 'secondary' : 'ghost'}
				size="sm"
				role="radio"
				aria-checked={status === f.value}
				onclick={() => {
					status = f.value;
					page = 1;
				}}
			>
				{f.label}
			</Button>
		{/each}
	</div>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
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
						<Table.Cell colspan={7}><Skeleton class="h-10 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={7} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							{m.common.retry}
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={7} class="py-10 text-center text-muted-foreground">
						{search || status ? mp.noMatch : mp.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as p (p.id)}
					<Table.Row class="relative">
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
							<p class="text-xs text-muted-foreground">{mp.variantCount(p.variant_count)}</p>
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
