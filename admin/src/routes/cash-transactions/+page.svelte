<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { CashTransaction, CashTxType } from '@sa-ecommerce/api';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button, buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import CashTxDialog from '#lib/components/finance/CashTxDialog.svelte';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import ReasonDialog from '#lib/components/finance/ReasonDialog.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { accountLabel, periodRange, type Period } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const TYPES: CashTxType[] = [
		'expense',
		'other_income',
		'transfer',
		'capital_in',
		'owner_draw',
		'account_out',
		'account_in',
		'adjustment'
	];
	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mx = $derived(mf.tx);
	const COLS = 6;
	const STATUSES: CashTransaction['status'][] = ['posted', 'voided'];
	const focus = $derived(appPage.url.searchParams.get('focus') ?? '');

	let searchInput = $state('');
	let search = $state('');
	let type = $state<CashTxType | ''>('');
	let status = $state<CashTransaction['status'][]>([]);
	let accountId = $state('');
	let from = $state('');
	let to = $state('');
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
	const first = () => (page = 1);

	const filterSelect = `${nativeSelect} w-full min-w-0 truncate`;
	const filtered = $derived(
		!!(search || type || status.length || accountId || from || to || branch.id)
	);

	const branches = useBranches();
	const accountsQ = createQuery(() => ({
		// A chosen branch also has what it shares with the others.
		queryKey: ['cash', 'accounts', { branch: branch.id, active: !!branch.id }],
		queryFn: () => branch.api.admin.cash.list({ active: !!branch.id || undefined })
	}));
	const accounts = $derived(accountsQ.data ?? []);
	const listQ = createQuery(() => ({
		queryKey: [
			'finance',
			'transactions',
			{ search, type, status, accountId, from, to, branch: branch.id, page }
		],
		queryFn: () =>
			branch.api.admin.finance.transactions.list({
				search: search || undefined,
				type: type || undefined,
				status,
				cash_account_id: accountId || undefined,
				from: from || undefined,
				to: to || undefined,
				page,
				limit: 20
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	// A transaction linked from the cash book may be on an older page: fetch it on its own.
	const focusQ = createQuery(() => ({
		queryKey: ['finance', 'transaction', focus],
		queryFn: () => api.admin.finance.transactions.get(focus),
		enabled: !!focus && !listQ.isPending && !rows.some((r) => r.id === focus)
	}));
	const shown = $derived(
		focusQ.data && page === 1 && !filtered && !rows.some((r) => r.id === focusQ.data.id)
			? [focusQ.data, ...rows]
			: rows
	);

	let recording = $state<CashTxType | null>(null);
	let voiding = $state<CashTransaction | null>(null);
	let voidOpen = $state(false);

	async function voidTx(reason: string) {
		if (!voiding) return;
		await api.admin.finance.transactions.void(voiding.id, reason);
		toast.success(mx.voided);
		void queryClient.invalidateQueries({ queryKey: ['finance'] });
		void queryClient.invalidateQueries({ queryKey: ['cash'] });
	}

	const ledgerAccount = (x: CashTransaction) =>
		(locale.current === 'en' && x.ledger_account_en) || x.ledger_account;

	/** Money in is positive; a transfer changes no total, so it carries no sign. */
	function signed(x: CashTransaction): string {
		if (['expense', 'owner_draw', 'account_out'].includes(x.type))
			return formatRupiah(`-${x.amount}`);
		return formatRupiah(x.amount);
	}
</script>

<PageHeader title={mx.title} description={mx.description}>
	{#snippet actions()}
		{#if may('cash.manage')}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger class={buttonVariants()}>
					<PlusIcon aria-hidden="true" />{mx.add}<ChevronDownIcon aria-hidden="true" />
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-68">
					{#each TYPES as k (k)}
						<DropdownMenu.Item onSelect={() => (recording = k)}>{mx.types[k]}</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}
	{/snippet}
</PageHeader>

<div
	class="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.3fr)] 2xl:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))_minmax(0,1.3fr)]"
>
	<div class="relative max-2xl:col-span-full">
		<label for="tx-search" class="sr-only">{mx.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="tx-search"
			type="search"
			bind:value={searchInput}
			placeholder={mx.search}
			class="pl-8"
		/>
	</div>
	<BranchFilter
		filter={branch}
		onchange={() => {
			accountId = '';
			first();
		}}
		class="w-full"
	/>
	<select aria-label={mx.allTypes} bind:value={type} onchange={first} class={filterSelect}>
		<option value="">{mx.allTypes}</option>
		{#each TYPES as k (k)}<option value={k}>{mx.types[k]}</option>{/each}
	</select>
	<select aria-label={mf.allAccounts} bind:value={accountId} onchange={first} class={filterSelect}>
		<option value="">{mf.allAccounts}</option>
		{#each accounts as a (a.id)}<option value={a.id}>{accountLabel(a, accounts)}</option>{/each}
	</select>
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: mx.statuses[value] }))}
		label={m.common.status}
		allLabel={mx.allStatuses}
		onchange={first}
		class="w-full min-w-0"
	/>
	<DateRangeFilter
		bind:from
		bind:to
		label={mx.period}
		onchange={first}
		class="max-lg:col-span-full"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mx.number}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mx.detail}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mf.account}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="text-right">{mf.amount}</Table.Head>
				<Table.Head class="hidden w-0 sm:table-cell">
					<span class="sr-only">{m.common.actions}</span>
				</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if shown.length === 0}
				<TableState
					cols={COLS}
					pending={listQ.isPending}
					error={listQ.error}
					empty={filtered ? mx.noMatch : mx.empty}
				/>
			{/if}
			{#each shown as x (x.id)}
				<Table.Row
					class={cn(
						x.id === focus && 'bg-primary/5',
						x.status === 'voided' && 'text-muted-foreground'
					)}
				>
					<Table.Cell class="align-top whitespace-normal">
						<span class="font-medium">
							{x.expense_category || ledgerAccount(x) || mx.types[x.type]}
						</span>
						{#if x.status === 'voided'}
							<Badge variant="destructive" class="ml-1">{mx.statuses.voided}</Badge>
						{/if}
						<p class="text-xs text-muted-foreground">
							<span class="font-mono">{x.number}</span> · {formatDate(
								x.business_date,
								locale.current
							)}
						</p>
						<div class="text-xs text-muted-foreground md:hidden">
							{@render accountsOf(x)}
							{@render details(x)}
						</div>
						{#if x.void_reason}<p class="text-xs text-destructive">{x.void_reason}</p>{/if}
					</Table.Cell>
					<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
						{@render details(x)}
					</Table.Cell>
					<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
						{@render accountsOf(x)}
					</Table.Cell>
					<Table.Cell class="hidden align-top whitespace-normal xl:table-cell">
						{x.branch || m.branches.company}
					</Table.Cell>
					<Table.Cell class="text-right align-top font-medium whitespace-nowrap tabular-nums">
						<span class={cn(x.status === 'voided' && 'line-through')}>{signed(x)}</span>
						<div class="mt-1 -mr-2 sm:hidden">{@render voidButton(x)}</div>
					</Table.Cell>
					<Table.Cell class="hidden align-top sm:table-cell">{@render voidButton(x)}</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>

<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />

<CashTxDialog bind:type={recording} branch={branch.id} />
<ReasonDialog
	bind:open={voidOpen}
	title={mx.voidTitle(voiding?.number ?? '')}
	body={mx.voidBody}
	action={mf.void}
	onconfirm={voidTx}
/>

{#snippet accountsOf(x: CashTransaction)}
	<p>{x.cash_account}{x.to_cash_account ? ` → ${x.to_cash_account}` : ''}</p>
	<BranchName name={x.branch} class="xl:hidden" />
{/snippet}

{#snippet details(x: CashTransaction)}
	{#if x.payee}<p>{x.payee}</p>{/if}
	{#if x.description}<p class="text-muted-foreground">{x.description}</p>{/if}
{/snippet}

{#snippet voidButton(x: CashTransaction)}
	{#if x.status === 'posted' && may('cash.void')}
		<Button
			variant="ghost"
			size="sm"
			class="text-destructive hover:text-destructive"
			onclick={() => {
				voiding = x;
				voidOpen = true;
			}}
		>
			{mf.void}
		</Button>
	{/if}
{/snippet}
