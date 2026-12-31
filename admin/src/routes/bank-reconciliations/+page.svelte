<script lang="ts">
	import { goto } from '$app/navigation';
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import type { BankReconciliation } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import StatementDialog from '#lib/components/finance/StatementDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { accountLabel } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const STATUSES: BankReconciliation['status'][] = ['draft', 'completed'];
	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mr = $derived(mf.rec);
	let accountId = $state('');
	let status = $state<BankReconciliation['status'][]>([]);
	let page = $state(1);
	let startOpen = $state(false);

	const accountsQ = createQuery(() => ({
		// A chosen branch also has what it shares with the others.
		queryKey: ['cash', 'accounts', branch.id ? 'active' : ''],
		queryFn: () => api.admin.cash.list({ active: !!branch.id || undefined })
	}));
	const accounts = $derived((accountsQ.data ?? []).filter((a) => a.type !== 'cash'));
	const listQ = createQuery(() => ({
		queryKey: ['finance', 'reconciliations', { accountId, status, page }],
		queryFn: () =>
			api.admin.finance.reconciliations.list({
				cash_account_id: accountId || undefined,
				status,
				page,
				limit: 20
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
</script>

<PageHeader title={mr.title} description={mr.description}>
	{#snippet actions()}
		{#if may('cash.manage')}
			<Button onclick={() => (startOpen = true)}><PlusIcon aria-hidden="true" />{mr.start}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="flex flex-wrap items-center gap-3">
	<select
		aria-label={mf.allAccounts}
		bind:value={accountId}
		onchange={() => (page = 1)}
		class="{nativeSelect} w-full sm:w-64"
	>
		<option value="">{mf.allAccounts}</option>
		{#each accounts as a (a.id)}<option value={a.id}>{accountLabel(a, accounts)}</option>{/each}
	</select>
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: mr.statuses[value] }))}
		label={m.common.status}
		allLabel={m.stockDocs.allStatuses}
		onchange={() => (page = 1)}
		class="w-full sm:w-44"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mr.number}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mf.account}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mr.statementDate}</Table.Head>
				<Table.Head class="text-right">{mr.statementBalance}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState
					cols={4}
					pending={listQ.isPending}
					error={listQ.error}
					empty={accountId || status.length ? m.stockDocs.noMatch : mr.empty}
				/>
			{/if}
			{#each rows as r (r.id)}
				<Table.Row>
					<Table.Cell class="align-top whitespace-normal">
						<a href="/bank-reconciliations/{r.id}" class="font-mono font-medium hover:underline">
							{r.number}
						</a>
						<Badge variant={r.status === 'completed' ? 'success' : 'muted'} class="ml-1">
							{mr.statuses[r.status]}
						</Badge>
						<p class="text-xs text-muted-foreground md:hidden">
							{r.cash_account} · {formatDate(r.statement_date, locale.current)}
						</p>
					</Table.Cell>
					<Table.Cell class="hidden align-top md:table-cell">{r.cash_account}</Table.Cell>
					<Table.Cell class="hidden align-top md:table-cell">
						{formatDate(r.statement_date, locale.current)}
					</Table.Cell>
					<Table.Cell class="text-right align-top font-medium tabular-nums">
						{formatRupiah(r.statement_balance)}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>

<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />

<StatementDialog
	bind:open={startOpen}
	onsaved={(r) => {
		void queryClient.invalidateQueries({ queryKey: ['finance', 'reconciliations'] });
		void goto(`/bank-reconciliations/${r.id}`);
	}}
/>
