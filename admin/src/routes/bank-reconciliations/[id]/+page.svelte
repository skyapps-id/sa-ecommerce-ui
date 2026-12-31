<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		createInfiniteQuery,
		createQuery,
		useQueryClient,
		type InfiniteData
	} from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { BankReconciliation, CashEntry, ListResult } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BankAdjustDialog from '#lib/components/finance/BankAdjustDialog.svelte';
	import StatementDialog from '#lib/components/finance/StatementDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate } from '#lib/stock.js';
	import DocLinks from '#lib/components/DocLinks.svelte';
	import { docHref } from '#lib/stockdocs.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mr = $derived(mf.rec);
	const id = $derived(page.params.id ?? '');
	const recs = api.admin.finance.reconciliations;

	let busy = $state(false);
	let editOpen = $state(false);
	let adjustOpen = $state(false);
	let removeOpen = $state(false);

	const docQ = createQuery(() => ({
		queryKey: ['finance', 'reconciliation', id],
		queryFn: () => recs.get(id)
	}));
	const doc = $derived(docQ.data);
	const draft = $derived(doc?.status === 'draft');
	/** Still being ticked, by someone who may. */
	const editable = $derived(draft && may('cash.manage'));
	const balanced = $derived(!!doc && Number(doc.difference) === 0);

	const entriesQ = createInfiniteQuery(() => ({
		queryKey: ['finance', 'reconciliation-entries', id],
		queryFn: ({ pageParam }) => recs.entries(id, { page: pageParam, limit: 100 }),
		initialPageParam: 1,
		getNextPageParam: (last, _all, p) => (last.pagination.has_more ? p + 1 : undefined)
	}));
	const rows = $derived(entriesQ.data?.pages.flatMap((p) => p.list) ?? []);

	function show(r: BankReconciliation) {
		queryClient.setQueryData(['finance', 'reconciliation', id], r);
		void queryClient.invalidateQueries({ queryKey: ['finance', 'reconciliations'] });
	}
	function reload(r: BankReconciliation) {
		show(r);
		void queryClient.invalidateQueries({ queryKey: ['finance', 'reconciliation-entries', id] });
		void queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
		void queryClient.invalidateQueries({ queryKey: ['cash'] });
	}

	async function run(fn: () => Promise<void>) {
		if (busy) return;
		busy = true;
		try {
			await fn();
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	// Clicks queue up, so ticking several rows quickly loses none of them.
	let queue: Promise<unknown> = Promise.resolve();
	function mark(entryId: string, ticked: boolean) {
		queryClient.setQueryData<InfiniteData<ListResult<CashEntry>>>(
			['finance', 'reconciliation-entries', id],
			(d) =>
				d && {
					...d,
					pages: d.pages.map((p) => ({
						...p,
						list: p.list.map((e) => (e.id === entryId ? { ...e, ticked } : e))
					}))
				}
		);
	}
	function tick(e: CashEntry) {
		const ticked = !e.ticked;
		mark(e.id, ticked);
		queue = queue.then(async () => {
			try {
				show(await recs.tick(id, { entry_ids: [e.id], ticked }));
			} catch (err) {
				mark(e.id, !ticked);
				toast.error(errorMessage(err));
			}
		});
	}
	const tickAll = (ticked: boolean) =>
		run(async () => {
			await queue;
			reload(await recs.tick(id, { all: true, ticked }));
		});
	const complete = () =>
		run(async () => {
			await queue;
			reload(await recs.complete(id));
			toast.success(mr.completed);
		});
	const reopen = () =>
		run(async () => {
			reload(await recs.reopen(id));
			toast.success(mr.reopened);
		});
	const remove = () =>
		run(async () => {
			await queue;
			await recs.remove(id);
			toast.success(mr.removed);
			await goto('/bank-reconciliations');
			void queryClient.invalidateQueries({ queryKey: ['finance', 'reconciliations'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
		});
</script>

<PageHeader
	title={doc?.number ?? mr.number}
	back={{ href: '/bank-reconciliations', label: mr.back }}
>
	{#snippet actions()}
		{#if doc}
			<Badge variant={draft ? 'muted' : 'success'}>{mr.statuses[doc.status]}</Badge>
			{#if editable}
				<Button variant="outline" onclick={() => (editOpen = true)}>{mr.edit}</Button>
			{/if}
		{/if}
	{/snippet}
</PageHeader>

{#if docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if docQ.isError}
	<p class="text-destructive">{errorMessage(docQ.error)}</p>
{:else if doc}
	<dl
		class="grid gap-x-4 gap-y-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
	>
		<ViewField
			label={mf.account}
			value={doc.cash_account}
			href="/cash-accounts/{doc.cash_account_id}"
		/>
		<ViewField label={mr.statementDate} value={formatDate(doc.statement_date, locale.current)} />
		<ViewField
			label={mr.statementBalance}
			value={formatRupiah(doc.statement_balance)}
			class="justify-end tabular-nums"
		/>
		<ViewField label={mf.notes} value={doc.notes} />
	</dl>

	<section class="space-y-3" aria-labelledby="rec-entries">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<div>
				<h2 id="rec-entries" class="font-semibold">{mr.entries}</h2>
				{#if editable}<p class="text-sm text-muted-foreground">{mr.entriesHint}</p>{/if}
			</div>
			{#if editable && rows.length}
				<div class="flex flex-wrap gap-2">
					<Button variant="outline" size="sm" disabled={busy} onclick={() => tickAll(true)}>
						{mr.tickAll}
					</Button>
					{#if doc.ticked_count > 0}
						<Button variant="ghost" size="sm" disabled={busy} onclick={() => tickAll(false)}>
							{mr.untickAll}
						</Button>
					{/if}
				</div>
			{/if}
		</div>
		<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="w-0"><span class="sr-only">{mr.ticked}</span></Table.Head>
						<Table.Head>{m.cash.entry}</Table.Head>
						<Table.Head class="hidden sm:table-cell">{mf.date}</Table.Head>
						<Table.Head class="text-right">{mf.amount}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#if rows.length === 0}
						<TableState
							cols={4}
							pending={entriesQ.isPending}
							error={entriesQ.error}
							empty={mr.noEntries}
						/>
					{/if}
					{#each rows as e (e.id)}
						<Table.Row class={cn(draft && e.ticked && 'bg-muted/40')}>
							<Table.Cell class="align-top">
								{#if editable}
									<input
										type="checkbox"
										class="size-4 align-middle accent-primary"
										aria-label={mr.tickLabel(
											e.reference_number || (m.cash.entryTypes[e.entry_type] ?? e.entry_type),
											formatRupiah(e.amount)
										)}
										checked={e.ticked}
										disabled={busy}
										onchange={() => tick(e)}
									/>
								{:else if e.ticked}
									<CheckIcon class="size-4 text-success-text" aria-label={mr.ticked} />
								{/if}
							</Table.Cell>
							<Table.Cell class="align-top whitespace-normal">
								<span class="font-medium">
									{m.cash.entryTypes[e.entry_type] ?? e.entry_type}
								</span>
								{#if e.reference_number}
									{@render ref(e.reference_type, e.reference_id, e.reference_number)}
								{/if}
								{#if e.notes}<p class="text-xs text-muted-foreground">{e.notes}</p>{/if}
								<p class="text-xs text-muted-foreground sm:hidden">
									{formatDate(e.business_date, locale.current)}
								</p>
							</Table.Cell>
							<Table.Cell class="hidden align-top sm:table-cell">
								{formatDate(e.business_date, locale.current)}
							</Table.Cell>
							<Table.Cell
								class={cn(
									'text-right align-top whitespace-nowrap tabular-nums',
									Number(e.amount) > 0 && 'text-success-text'
								)}
							>
								{formatRupiah(e.amount)}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
		{#if entriesQ.hasNextPage}
			<div class="flex justify-center">
				<Button
					variant="outline"
					disabled={entriesQ.isFetchingNextPage}
					onclick={() => entriesQ.fetchNextPage()}
				>
					{m.cash.more}
				</Button>
			</div>
		{/if}
	</section>

	<DocSummary>
		<dl class="space-y-2 text-sm">
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">
					{mr.opening}
					{#if doc.opening_date}
						<span class="block text-xs">
							{mr.openingFrom(formatDate(doc.opening_date, locale.current))}
						</span>
					{/if}
				</dt>
				<dd class="tabular-nums">{formatRupiah(doc.opening_balance)}</dd>
			</div>
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">{mr.ticked} ({doc.ticked_count})</dt>
				<dd class="tabular-nums">{formatRupiah(doc.ticked_amount)}</dd>
			</div>
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">{mr.statementBalance}</dt>
				<dd class="tabular-nums">{formatRupiah(doc.statement_balance)}</dd>
			</div>
			<div class="flex justify-between gap-4 border-t pt-3 text-lg font-bold">
				<dt>{mr.difference}</dt>
				<dd
					class={cn('tabular-nums', balanced ? 'text-success-text' : 'text-destructive')}
					aria-live="polite"
				>
					{formatRupiah(doc.difference)}
				</dd>
			</div>
		</dl>
		<p class={cn('text-sm', balanced ? 'text-success-text' : 'text-muted-foreground')}>
			{#if !draft}
				{mr.completedBy(
					doc.completed_by_name,
					formatDateTime(doc.completed_at ?? '', locale.current)
				)}
			{:else}
				{balanced ? mr.balanced : mr.unbalanced}
			{/if}
		</p>
		{#snippet actions()}
			{#if editable}
				<Button
					variant="ghost"
					class="text-destructive hover:text-destructive"
					disabled={busy}
					onclick={() => (removeOpen = true)}
				>
					{mr.remove}
				</Button>
				<Button variant="outline" disabled={busy} onclick={() => (adjustOpen = true)}>
					{mr.adjust}
				</Button>
				<Button disabled={busy || !balanced} onclick={complete}>{mr.complete}</Button>
			{:else if !draft && may('cash.void')}
				<Button variant="outline" disabled={busy} onclick={reopen}>{mr.reopen}</Button>
			{/if}
		{/snippet}
	</DocSummary>

	<StatementDialog bind:open={editOpen} editing={doc} onsaved={reload} />
	<BankAdjustDialog bind:open={adjustOpen} {doc} onsaved={reload} />
	<AlertDialog.Root bind:open={removeOpen}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{mr.remove} {doc.number}?</AlertDialog.Title>
				<AlertDialog.Description>{mr.removeBody}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
				<AlertDialog.Action variant="destructive" disabled={busy} onclick={remove}>
					{mr.remove}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/if}

{#snippet ref(type: string, refId: string | null, number: string)}
	<p class="text-xs text-muted-foreground">
		{m.cash.refs[type] ?? type}
		{#if refId && docHref(type, refId, number)}
			<DocLinks {type} id={refId} {number} />
		{:else}
			<span class="font-mono">{number}</span>
		{/if}
	</p>
{/snippet}
