<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { JournalSource } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import JournalSourceCell from '#lib/components/ledger/JournalSourceCell.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatLedger, JOURNAL_SOURCES } from '#lib/ledger.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mj = $derived(ma.journals);

	let searchInput = $state('');
	let search = $state('');
	let source = $state<JournalSource[]>([]);
	let from = $state('');
	let to = $state('');
	const branch = new Filter();
	let page = $state(1);
	const first = () => (page = 1);
	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				first();
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const listQ = createQuery(() => ({
		queryKey: ['ledger', 'journals', { search, source, from, to, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.ledger.journals.list({ search, source, from, to, page, limit: 20 }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
</script>

<PageHeader title={mj.title} description={mj.description}>
	{#snippet actions()}
		{#if stateQ.data?.started_at && may('ledger.manage')}
			<Button href="/journals/new"><PlusIcon aria-hidden="true" />{mj.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<LedgerNotice followed />

<div class="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_11rem_14rem_17rem]">
	<div class="relative max-xl:col-span-full">
		<label for="ju-search" class="sr-only">{mj.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="ju-search"
			type="search"
			bind:value={searchInput}
			placeholder={mj.search}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={first} class="w-full" />
	<MultiSelect
		bind:value={source}
		options={JOURNAL_SOURCES.map((value) => ({ value, label: ma.sources[value] }))}
		label={mj.source}
		allLabel={mj.allSources}
		onchange={first}
		class="w-full min-w-0"
	/>
	<DateRangeFilter
		bind:from
		bind:to
		label={m.finance.tx.period}
		onchange={first}
		class="max-lg:col-span-full"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="pl-5">{mj.number}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mj.source}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{mj.about}</Table.Head>
				<Table.Head class="pr-5 text-right">{ma.total}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState
					cols={5}
					pending={listQ.isPending}
					error={listQ.error}
					empty={search || source.length || from || to ? mj.noMatch : mj.empty}
				/>
			{/if}
			{#each rows as j (j.id)}
				<Table.Row>
					<Table.Cell class="pl-5 align-top whitespace-normal">
						<a href="/journals/{j.id}" class="font-mono font-medium hover:underline">{j.number}</a>
						<p class="text-xs text-muted-foreground">{formatDate(j.entry_date, locale.current)}</p>
						<BranchName name={j.branch} class="xl:hidden" />
						<div class="mt-1 text-xs sm:hidden">{@render sourceOf(j)}</div>
					</Table.Cell>
					<Table.Cell class="hidden align-top whitespace-normal sm:table-cell">
						{@render sourceOf(j)}
					</Table.Cell>
					<Table.Cell class="hidden align-top whitespace-normal xl:table-cell">
						{j.branch || m.branches.company}
					</Table.Cell>
					<Table.Cell
						class="hidden align-top whitespace-normal text-muted-foreground lg:table-cell"
					>
						{j.description}
					</Table.Cell>
					<Table.Cell class="pr-5 text-right align-top font-medium tabular-nums">
						{formatLedger(j.total)}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>

<Pager bind:page hasMore={listQ.data?.has_more ?? false} />

{#snippet sourceOf(j: (typeof rows)[number])}
	<JournalSourceCell
		source={j.source}
		sourceId={j.source_id}
		number={j.source_number}
		isVoid={j.is_void}
	/>
{/snippet}
