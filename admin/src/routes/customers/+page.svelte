<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import CustomerDialog from '#lib/components/customers/CustomerDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatQty } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { page as appPage } from '$app/state';
	import { goto, replaceState } from '$app/navigation';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mc = $derived(m.customers);
	const LIMIT = 20;
	let adding = $state(false);
	const url = appPage.url.searchParams;

	// The filter lives in the URL so a reload or the back button keeps it.
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	let tier = $state<string[]>((url.get('tier') ?? '').split(',').filter(Boolean));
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

	$effect(() => {
		const q = new URLSearchParams();
		if (search) q.set('q', search);
		if (tier.length) q.set('tier', tier.join(','));
		try {
			replaceState(q.size ? `?${q}` : appPage.url.pathname, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const loyaltyQ = createQuery(() => ({
		queryKey: ['settings', 'loyalty'],
		queryFn: () => api.admin.settings.loyalty()
	}));
	const loyalty = $derived(loyaltyQ.data?.enabled ? loyaltyQ.data : undefined);
	const cols = $derived(loyalty ? 6 : 4);

	const listQ = createQuery(() => ({
		queryKey: ['customers', 'list', { search, tier, page }],
		queryFn: () => api.admin.customers.list({ q: search, tier, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
</script>

<PageHeader title={mc.title} description={mc.description}>
	{#snippet actions()}
		{#if may('store_sale.manage') || may('receivable.manage')}
			<Button onclick={() => (adding = true)}>
				<PlusIcon aria-hidden="true" />{mc.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="flex flex-wrap items-center gap-3">
	<div class="relative w-full sm:max-w-xs">
		<label for="customer-search" class="sr-only">{mc.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="customer-search"
			type="search"
			bind:value={searchInput}
			placeholder={mc.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	{#if loyalty}
		<MultiSelect
			bind:value={tier}
			options={loyalty.tiers.map((x) => ({ value: x.id, label: x.name }))}
			label={mc.tier}
			allLabel={mc.allTiers}
			onchange={() => (page = 1)}
			class="w-full sm:w-44"
		/>
	{/if}
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mc.customer}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{mc.phone}</Table.Head>
				{#if loyalty}
					<Table.Head>{mc.tier}</Table.Head>
					<Table.Head class="text-right">{mc.points}</Table.Head>
				{/if}
				<Table.Head class="hidden md:table-cell">{mc.lastOrder}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{mc.joined}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState
					{cols}
					pending={listQ.isPending}
					error={listQ.error}
					empty={search || tier.length ? mc.noMatch : mc.none}
				/>
			{:else}
				{#each rows as c (c.id)}
					<Table.Row class="relative">
						<Table.Cell class="w-full max-w-0 min-w-36 md:max-w-64">
							<!-- The link covers the row so the whole row opens the customer. -->
							<a
								href="/customers/{c.id}"
								class="block truncate font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{c.name}
							</a>
							<p class="truncate text-xs text-muted-foreground">
								{#if c.email}{c.email}{:else if c.phone}<span class="lg:hidden">
										{c.phone}
									</span>{/if}
							</p>
							{#if !c.has_account || Number(c.owed)}
								<p class="mt-1 flex flex-wrap gap-1">
									{#if !c.has_account}<Badge variant="muted">{mc.noAccountShort}</Badge>{/if}
									{#if Number(c.owed)}
										<Badge variant="warning">{mc.owes(formatRupiah(c.owed))}</Badge>
									{/if}
								</p>
							{/if}
						</Table.Cell>
						<Table.Cell class="hidden text-muted-foreground tabular-nums lg:table-cell">
							{c.phone || '-'}
						</Table.Cell>
						{#if loyalty}
							<Table.Cell>
								{#if c.tier}<Badge variant="secondary">{c.tier.name}</Badge>{/if}
							</Table.Cell>
							<Table.Cell class="text-right font-medium tabular-nums">
								{formatQty(String(c.points), locale.current)}
							</Table.Cell>
						{/if}
						<Table.Cell class="hidden text-muted-foreground md:table-cell">
							{c.last_order_at ? formatDateTime(c.last_order_at, locale.current) : mc.neverBought}
						</Table.Cell>
						<Table.Cell class="hidden text-muted-foreground xl:table-cell">
							{formatDateTime(c.created_at, locale.current)}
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

<CustomerDialog bind:open={adding} onsaved={(c) => goto(`/customers/${c.id}`)} />
