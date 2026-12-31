<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import Undo2Icon from '@lucide/svelte/icons/undo-2';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import DocLinks from '#lib/components/DocLinks.svelte';
	import BranchName from '#lib/components/BranchName.svelte';
	import ReasonDialog from '#lib/components/finance/ReasonDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { accountName, debitAdds, formatLedger } from '#lib/ledger.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mj = $derived(ma.journals);
	const id = $derived(page.params.id ?? '');
	let reversing = $state(false);

	const branches = useBranches();
	const docQ = createQuery(() => ({
		queryKey: ['ledger', 'journal', id],
		queryFn: () => api.admin.ledger.journals.get(id)
	}));
	const j = $derived(docQ.data);
	const accountsQ = createQuery(() => ({
		queryKey: ['ledger', 'accounts'],
		queryFn: () => api.admin.ledger.accounts.list()
	}));
	/** Whether a line adds to its account; undefined until the accounts are here. */
	function adds(l: { account_id: string; debit: string }): boolean | undefined {
		const a = accountsQ.data?.find((x) => x.id === l.account_id);
		return a && debitAdds(a.type) === (l.debit !== '0');
	}
	const reversible = $derived(!!j && j.source === 'manual' && !j.reverses_id && !j.reversed_by_id);

	/** There is a document or another journal to name. */
	const linked = $derived(!!j && !!(j.reverses_id || j.reversed_by_id || j.source_number));

	/** Debits first, also on a reversal, whose lines are the original's swapped. */
	const lines = $derived([
		...(j?.lines ?? []).filter((l) => l.debit !== '0'),
		...(j?.lines ?? []).filter((l) => l.debit === '0')
	]);

	async function reverse(reason: string) {
		const back = await api.admin.ledger.journals.reverse(id, reason);
		toast.success(mj.reversed);
		void queryClient.invalidateQueries({ queryKey: ['ledger'] });
		await goto(`/journals/${back.id}`);
	}
</script>

<PageHeader title={j?.number ?? mj.number} back={{ href: '/journals', label: mj.back }}>
	{#snippet actions()}
		{#if j?.is_void}<Badge variant="destructive">{ma.void}</Badge>{/if}
		{#if reversible && may('ledger.manage')}
			<Button variant="outline" onclick={() => (reversing = true)}>
				<Undo2Icon aria-hidden="true" />{mj.reverse}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if docQ.isError}
	<p class="text-destructive">{errorMessage(docQ.error)}</p>
{:else if j}
	<section class="rounded-xl border bg-card p-4 shadow-xs">
		<dl class={cn('grid gap-x-4 gap-y-3', linked ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
			<ViewField label={ma.date} value={formatDate(j.entry_date, locale.current)} />
			<ViewField label={mj.source} value={ma.sources[j.source]} />
			{#if j.reverses_id}
				<ViewField label={mj.reverses} value={j.reverses_number} href="/journals/{j.reverses_id}" />
			{:else if j.reversed_by_id}
				<ViewField
					label={mj.reversedBy}
					value={j.reversed_by_number}
					href="/journals/{j.reversed_by_id}"
				/>
			{:else if j.source_number}
				<ViewField label={mj.document}>
					<DocLinks type={j.source} id={j.source_id} number={j.source_number} class="" />
				</ViewField>
			{/if}
			<ViewField label={mj.about} value={j.description} wrapClass="sm:col-span-full" />
		</dl>
		<p class="mt-3 text-xs text-muted-foreground">
			{j.source === 'manual' ? `${mj.createdBy}: ${j.created_by_name || '-'}` : mj.automaticBy} ·
			{formatDateTime(j.created_at, locale.current)}
		</p>
	</section>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root aria-label={mj.lines}>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-5">{ma.account}</Table.Head>
					{#if branches.known}
						<Table.Head class="hidden md:table-cell">{m.branches.branch}</Table.Head>
					{/if}
					<Table.Head class="hidden sm:table-cell">{mj.effect}</Table.Head>
					<Table.Head class="pr-5 text-right sm:hidden">{m.finance.amount}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{ma.debit}</Table.Head>
					<Table.Head class="hidden pr-5 text-right sm:table-cell">{ma.credit}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each lines as l, i (i)}
					<Table.Row>
						<Table.Cell
							class={cn('align-top whitespace-normal', l.debit === '0' ? 'pl-9' : 'pl-5')}
						>
							<a href="/general-ledger?account={l.account_id}" class="hover:underline">
								<span
									class="mr-2 font-mono text-xs whitespace-nowrap text-muted-foreground max-sm:block"
								>
									{l.account_code}
								</span>{accountName(
									{ name: l.account_name, name_en: l.account_name_en },
									locale.current
								)}
							</a>
							{#if l.memo}<p class="text-xs text-muted-foreground">{l.memo}</p>{/if}
							{#if branches.known}<BranchName name={l.branch_name} class="md:hidden" />{/if}
							<div class="mt-1 text-xs sm:hidden">{@render effect(adds(l))}</div>
						</Table.Cell>
						{#if branches.known}
							<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
								{l.branch_name || m.branches.company}
							</Table.Cell>
						{/if}
						<Table.Cell class="hidden align-top sm:table-cell">
							{@render effect(adds(l))}
						</Table.Cell>
						<Table.Cell class="pr-5 text-right align-top tabular-nums sm:hidden">
							{formatLedger(l.debit === '0' ? l.credit : l.debit)}
							<p class="text-xs text-muted-foreground">
								{l.debit === '0' ? ma.credit : ma.debit}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums sm:table-cell">
							{l.debit === '0' ? '' : formatLedger(l.debit)}
						</Table.Cell>
						<Table.Cell class="hidden pr-5 text-right align-top tabular-nums sm:table-cell">
							{l.credit === '0' ? '' : formatLedger(l.credit)}
						</Table.Cell>
					</Table.Row>
				{/each}
				<Table.Row class="bg-muted/60 font-semibold hover:bg-muted/60">
					<Table.Cell class="pl-5">{ma.total}</Table.Cell>
					{#if branches.known}<Table.Cell class="hidden md:table-cell"></Table.Cell>{/if}
					<Table.Cell class="hidden sm:table-cell"></Table.Cell>
					<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
						{formatLedger(j.total)}
					</Table.Cell>
					<Table.Cell class="pr-5 text-right tabular-nums">{formatLedger(j.total)}</Table.Cell>
				</Table.Row>
			</Table.Body>
		</Table.Root>
	</div>

	<ReasonDialog
		bind:open={reversing}
		title={mj.reverseTitle(j.number)}
		body={mj.reverseBody}
		action={mj.reverse}
		onconfirm={reverse}
		maxlength={300}
	/>
{/if}

<!-- What the line does to its account's balance, without the debit and credit rules. -->
{#snippet effect(more: boolean | undefined)}
	{#if more !== undefined}
		<span class="inline-flex items-center gap-1.5 text-muted-foreground">
			{#if more}
				<ArrowUpIcon class="size-4 text-primary" aria-hidden="true" />{ma.up}
			{:else}
				<ArrowDownIcon class="size-4 text-primary" aria-hidden="true" />{ma.down}
			{/if}
		</span>
	{/if}
{/snippet}
