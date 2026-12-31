<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { DocStatus } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { docBadge, formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mr = $derived(m.purchaseReturns);
	const md = $derived(m.stockDocs);
	const LIMIT = 20;
	const COLS = 5;
	const STATUSES: DocStatus[] = ['draft', 'posted', 'cancelled'];

	let searchInput = $state('');
	let search = $state('');
	let status = $state<DocStatus[]>([]);
	const branch = new Filter();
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

	const listQ = createQuery(() => ({
		queryKey: ['purchasing', 'returns', { search, status, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.purchasing.returns.list({
				search: search || undefined,
				status,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
</script>

<PageHeader title={mr.title} description={mr.description}>
	{#snippet actions()}
		{#if may('purchase.manage')}
			<Button href="/purchase-returns/new{branch.query}">
				<PlusIcon aria-hidden="true" />{mr.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 sm:flex">
	<div class="relative max-sm:col-span-full sm:w-72">
		<label for="pr-search" class="sr-only">{md.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="pr-search"
			type="search"
			bind:value={searchInput}
			placeholder={md.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full sm:w-44" />
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: md.status[value] }))}
		label={md.statusLabel}
		allLabel={md.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 sm:w-44"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{md.number}</Table.Head>
				<Table.Head class="hidden md:table-cell">{m.purchasing.supplier}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mr.settlement}</Table.Head>
				<Table.Head class="text-right">{mr.total}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-destructive">
						{errorMessage(listQ.error)}
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{search || status.length ? mr.noMatch : mr.empty}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as r (r.id)}
					<Table.Row class="relative">
						<Table.Cell class="whitespace-normal">
							<a
								href="/purchase-returns/{r.id}"
								class="font-mono font-medium after:absolute after:inset-0 hover:underline"
							>
								{r.number ?? md.draftNumber}
							</a>
							<span class="ml-2">
								<Badge variant={docBadge[r.status]}>{md.status[r.status]}</Badge>
							</span>
							<p class="mt-0.5 text-xs text-muted-foreground">
								{formatDate(r.business_date, locale.current)} · {r.warehouse} · {md.linesN(r.lines)}
							</p>
							<BranchName name={r.branch} class="xl:hidden" />
							<p class="text-xs md:hidden">{r.supplier}</p>
							<p class="text-xs text-muted-foreground sm:hidden">{mr.settlements[r.settlement]}</p>
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal md:table-cell">{r.supplier}</Table.Cell>
						<Table.Cell class="hidden whitespace-normal xl:table-cell">{r.branch}</Table.Cell>
						<Table.Cell class="hidden sm:table-cell">{mr.settlements[r.settlement]}</Table.Cell>
						<Table.Cell class="text-right font-medium whitespace-nowrap tabular-nums">
							{formatRupiah(r.total_amount)}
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
