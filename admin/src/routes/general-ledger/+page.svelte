<script lang="ts">
	import { goto } from '$app/navigation';
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import BranchName from '#lib/components/BranchName.svelte';
	import JournalSourceCell from '#lib/components/ledger/JournalSourceCell.svelte';
	import LedgerAccountSelect from '#lib/components/ledger/LedgerAccountSelect.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { TooManyRowsError, type SheetTable } from '#lib/export.js';
	import { accountName, debitAdds, formatLedger } from '#lib/ledger.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { validPeriod } from '#lib/reports.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const ma = $derived(m.accounting);

	const accountsQ = createQuery(() => ({
		queryKey: ['ledger', 'accounts'],
		queryFn: () => api.admin.ledger.accounts.list()
	}));
	const accounts = $derived(accountsQ.data ?? []);
	// Without a choice: the first cash or bank account.
	const id = $derived(
		appPage.url.searchParams.get('account') ||
			(accounts.find((a) => a.type === 'cash_bank') ?? accounts[0])?.id ||
			''
	);
	const branch = new Filter(appPage.url.searchParams.get('branch'));
	const branches = useBranches();
	const branchName = $derived(branches.list.find((b) => b.id === branch.id)?.name ?? '');
	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	// Another account, branch or period starts at its first page.
	const view = $derived(`${id}|${branch.id}|${range.from}|${range.to}`);
	let paging = $state({ view: '', page: 1 });
	const page = $derived(paging.view === view ? paging.page : 1);

	const ledgerQ = createQuery(() => ({
		queryKey: ['ledger', 'entries', id, branch.id, range, page],
		queryFn: () => branch.api.admin.ledger.accounts.entries(id, { ...range, page, limit: 50 }),
		enabled: !!id && validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const data = $derived(ledgerQ.data);
	// Two cards side by side on a phone.
	const SMALL = 'max-sm:text-base';
	const side = (debit: boolean) =>
		data ? (debitAdds(data.account.type) === debit ? ma.addsTo : ma.takesFrom) : '';
	/** Reads every page: a file has the whole period. */
	async function table(): Promise<SheetTable> {
		const MAX_PAGES = 100;
		const read = (page: number) =>
			branch.api.admin.ledger.accounts.entries(id, { ...range, page, limit: 100 });
		let part = await read(1);
		const entries = [...part.entries];
		for (let page = 2; part.has_more; page++) {
			if (page > MAX_PAGES) throw new TooManyRowsError();
			part = await read(page);
			entries.push(...part.entries);
		}
		return {
			columns: [
				{ label: m.reports.columns.date, type: 'date' },
				{ label: ma.journals.title, type: 'text' },
				{ label: ma.journals.source, type: 'text' },
				{ label: m.reports.columns.number, type: 'text' },
				{ label: ma.journals.about, type: 'text' },
				...[ma.debit, ma.credit, ma.balance].map((label) => ({ label, type: 'number' as const }))
			],
			rows: [
				{ cells: ['', '', '', '', ma.opening, '', '', part.opening], bold: true },
				...entries.map((e) => ({
					cells: [
						e.entry_date,
						e.journal_number,
						ma.sources[e.source],
						e.source_number,
						e.memo || e.description,
						e.debit === '0' ? '' : e.debit,
						e.credit === '0' ? '' : e.credit,
						e.balance
					]
				})),
				{
					cells: ['', '', '', '', ma.closing, part.debit, part.credit, part.closing],
					bold: true
				}
			]
		};
	}
	const accountTitle = $derived(
		data
			? `${ma.ledger.title} ${data.account.code} ${accountName(data.account, locale.current)}`
			: ma.ledger.title
	);
	const stat = (v: string | undefined) => (ledgerQ.isError ? '-' : v && formatLedger(v));
</script>

<PageHeader title={ma.ledger.title} description={ma.ledger.description} />
<LedgerNotice />

<div class="grid gap-3 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
	<div class="min-w-0 space-y-1.5">
		<Label for="gl-account">{ma.account}</Label>
		<LedgerAccountSelect
			id="gl-account"
			value={id}
			{accounts}
			onchange={(next) => goto(`?account=${next}${branch.link}`, { replace: true, reset: false })}
		/>
	</div>
	<div class="min-w-0 space-y-3">
		<PeriodFilter>
			<BranchFilter filter={branch} labelled class="max-sm:w-full sm:w-44" />
			<DownloadMenu
				scope={branchName}
				title={accountTitle}
				dates={[range.from, range.to]}
				{table}
				disabled={!data || ledgerQ.isPlaceholderData}
			/>
		</PeriodFilter>
	</div>
</div>

<div
	class={cn('space-y-6 transition-opacity', ledgerQ.isPlaceholderData && 'opacity-50')}
	aria-busy={ledgerQ.isFetching}
>
	{#if data?.shared && branchName}
		<p role="note" class="rounded-lg border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
			{ma.ledger.shared(branchName)}
		</p>
	{/if}
	<div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
		<ReportStat label={ma.opening} value={stat(data?.opening)} tone={SMALL}>
			{formatDate(range.from, locale.current)}
		</ReportStat>
		<ReportStat label={ma.debit} value={stat(data?.debit)} tone={SMALL}>{side(true)}</ReportStat>
		<ReportStat label={ma.credit} value={stat(data?.credit)} tone={SMALL}>{side(false)}</ReportStat>
		<ReportStat
			label={ma.closing}
			value={stat(data?.closing)}
			tone={cn(SMALL, data?.closing.startsWith('-') && 'text-destructive')}
		>
			{formatDate(range.to, locale.current)}
		</ReportStat>
	</div>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-5">{ma.journals.title}</Table.Head>
					<Table.Head class="hidden md:table-cell">{ma.journals.source}</Table.Head>
					<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
					<Table.Head class="hidden xl:table-cell">{ma.journals.about}</Table.Head>
					<Table.Head class="pr-5 text-right sm:hidden">{m.finance.amount}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{ma.debit}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{ma.credit}</Table.Head>
					<Table.Head class="hidden pr-5 text-right sm:table-cell">{ma.balance}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if !data?.entries.length}
					<TableState
						cols={8}
						pending={ledgerQ.isPending && !accountsQ.isError}
						error={ledgerQ.error ?? accountsQ.error}
						empty={ma.noMovement}
					/>
				{/if}
				{#each data?.entries ?? [] as e, i (`${e.journal_id}-${i}`)}
					<Table.Row>
						<Table.Cell class="pl-5 align-top whitespace-normal">
							<a href="/journals/{e.journal_id}" class="font-mono font-medium hover:underline">
								{e.journal_number}
							</a>
							<p class="text-xs text-muted-foreground">
								{formatDate(e.entry_date, locale.current)}
							</p>
							<BranchName name={e.branch} class="xl:hidden" />
							<div class="mt-1 text-xs md:hidden">
								<JournalSourceCell
									source={e.source}
									sourceId={e.source_id}
									number={e.source_number}
									isVoid={e.is_void}
								/>
							</div>
						</Table.Cell>
						<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
							<JournalSourceCell
								source={e.source}
								sourceId={e.source_id}
								number={e.source_number}
								isVoid={e.is_void}
							/>
						</Table.Cell>
						<Table.Cell class="hidden align-top whitespace-normal xl:table-cell">
							{e.branch || m.branches.company}
						</Table.Cell>
						<Table.Cell
							class="hidden align-top whitespace-normal text-muted-foreground xl:table-cell"
						>
							{e.memo || e.description}
						</Table.Cell>
						<Table.Cell class="pr-5 text-right align-top tabular-nums sm:hidden">
							{formatLedger(e.debit === '0' ? e.credit : e.debit)}
							<p class="text-xs text-muted-foreground">
								{e.debit === '0' ? ma.credit : ma.debit}
							</p>
							<p class="mt-1 text-xs text-muted-foreground">
								{ma.balance}
								{formatLedger(e.balance)}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums sm:table-cell">
							{e.debit === '0' ? '' : formatLedger(e.debit)}
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums sm:table-cell">
							{e.credit === '0' ? '' : formatLedger(e.credit)}
						</Table.Cell>
						<Table.Cell
							class="hidden pr-5 text-right align-top text-muted-foreground tabular-nums sm:table-cell"
						>
							{formatLedger(e.balance)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>

<Pager
	bind:page={() => page, (next) => (paging = { view, page: next })}
	hasMore={data?.has_more ?? false}
/>
