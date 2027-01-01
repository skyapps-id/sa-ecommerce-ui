<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { StoreBuyer } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import BuyerDialog from '#lib/components/receivables/BuyerDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { may } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mb = $derived(m.receivables.buyers);
	const COLS = 5;
	const LIMIT = 20;
	const manage = $derived(may('receivable.manage'));

	let searchInput = $state('');
	let search = $state('');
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
		queryKey: ['receivables', 'buyers', { search, page }],
		queryFn: () =>
			api.admin.receivables.buyers.list({ search: search || undefined, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	let open = $state(false);
	let editing = $state<StoreBuyer | null>(null);
	function edit(b: StoreBuyer | null) {
		editing = b;
		open = true;
	}
</script>

<PageHeader title={mb.title} description={mb.description}>
	{#snippet actions()}
		{#if may('receivable.manage', 'store_sale.manage')}
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mb.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="relative w-full sm:max-w-xs">
	<label for="sb-search" class="sr-only">{mb.searchPlaceholder}</label>
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		id="sb-search"
		type="search"
		bind:value={searchInput}
		placeholder={mb.searchPlaceholder}
		class="pl-8"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mb.name}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mb.address}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mb.limit}</Table.Head>
				<Table.Head class="text-right">{m.receivables.debt}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 4 }, i (i)}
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
			{:else}
				{#each rows as b (b.id)}
					<Table.Row class={cn(!b.is_active && 'text-muted-foreground')}>
						<Table.Cell class="whitespace-normal">
							<a href="/receivables/{b.id}" class="font-medium hover:underline">{b.name}</a>
							{#if !b.is_active}<Badge variant="muted" class="ml-1">{mb.inactive}</Badge>{/if}
							<p class="text-xs text-muted-foreground">{b.phone}</p>
							{#if b.credit_limit}
								<p class="text-xs text-muted-foreground sm:hidden">
									{mb.limitOf(formatRupiah(b.credit_limit))}
								</p>
							{/if}
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal text-muted-foreground md:table-cell">
							{b.address || '-'}
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
							{b.credit_limit ? formatRupiah(b.credit_limit) : mb.noLimit}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums">
							{Number(b.owed) ? formatRupiah(b.owed) : '-'}
						</Table.Cell>
						<Table.Cell>
							{#if manage}
								<Button
									variant="ghost"
									size="icon-sm"
									onclick={() => edit(b)}
									aria-label={mb.edit(b.name)}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
							{/if}
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
							{search ? mb.noMatch : mb.empty}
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

<BuyerDialog bind:open {editing} />
