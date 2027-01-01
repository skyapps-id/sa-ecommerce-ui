<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import ReceivePaymentDialog from '#lib/components/receivables/ReceivePaymentDialog.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { findDebtors } from '#lib/receivables.js';
	import { formatDate, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mh = $derived(m.receivables);
	const COLS = 6;
	const today = todayJakarta();

	const branch = new Filter(page.url.searchParams.get('branch'));
	const q = createQuery(() => ({
		queryKey: ['receivables', 'list', { branch: branch.id }],
		queryFn: () => branch.api.admin.receivables.list()
	}));
	// The whole list is here already, so it is searched here.
	let search = $state('');
	const rows = $derived(findDebtors(q.data?.list ?? [], search));

	let payOpen = $state(false);
	let paying = $state('');
	function pay(customerId: string) {
		paying = customerId;
		payOpen = true;
	}
</script>

<div class="grid gap-3 sm:grid-cols-3">
	{@render stat(mh.debt, q.data?.debt, '')}
	{@render stat(mh.overdue, q.data?.overdue, 'text-destructive')}
	{@render stat(mh.dueSoon, q.data?.due_soon, 'text-warning-text')}
</div>

<div class="flex flex-col gap-3 sm:flex-row">
	<div class="relative flex-1 sm:max-w-sm">
		<label for="debt-search" class="sr-only">{mh.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="debt-search"
			type="search"
			bind:value={search}
			placeholder={mh.searchPlaceholder}
			autocomplete="off"
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} class="w-full sm:w-52" />
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mh.customer}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mh.sales}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mh.nextDue}</Table.Head>
				<Table.Head class="text-right">{mh.debt}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if q.isPending}
				{#each { length: 3 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if q.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-destructive">
						{errorMessage(q.error)}
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{search.trim() ? mh.noMatch : mh.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as r (r.customer_id)}
					<Table.Row>
						<Table.Cell class="whitespace-normal">
							<a href="/receivables/{r.customer_id}" class="font-medium hover:underline">
								{r.customer}
							</a>
							<p class="text-xs text-muted-foreground">{r.phone}</p>
							<p class="text-xs text-muted-foreground md:hidden">
								{mh.salesN(r.sales)}{r.next_due
									? ` · ${formatDate(r.next_due, locale.current)}`
									: ''}
							</p>
							<BranchName name={r.branch} class="xl:hidden" />
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal xl:table-cell">{r.branch}</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
							{r.sales}
						</Table.Cell>
						<Table.Cell
							class={cn(
								'hidden md:table-cell',
								r.next_due && r.next_due < today && 'font-medium text-destructive'
							)}
						>
							{formatDate(r.next_due, locale.current)}
						</Table.Cell>
						<Table.Cell class="text-right whitespace-nowrap tabular-nums">
							<span class="font-medium">{formatRupiah(r.debt)}</span>
							{#if Number(r.overdue)}
								<p class="text-xs text-destructive">
									{mh.overdue} <span class="block sm:inline">{formatRupiah(r.overdue)}</span>
								</p>
							{:else if Number(r.due_soon)}
								<p class="text-xs text-warning-text">
									{mh.dueSoon} <span class="block sm:inline">{formatRupiah(r.due_soon)}</span>
								</p>
							{/if}
						</Table.Cell>
						<Table.Cell>
							{#if may('receivable.pay')}
								<Button
									size="sm"
									onclick={() => pay(r.customer_id)}
									aria-label={mh.pay.of(r.customer)}
								>
									{mh.pay.short}
								</Button>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

{#snippet stat(label: string, value: string | undefined, tone: string)}
	<div class="rounded-xl border bg-card p-4 shadow-xs">
		<p class="text-sm text-muted-foreground">{label}</p>
		{#if value === undefined}
			<Skeleton class="mt-1 h-8 w-32" />
		{:else}
			<p class={cn('text-2xl font-semibold tabular-nums', Number(value) > 0 && tone)}>
				{formatRupiah(value)}
			</p>
		{/if}
	</div>
{/snippet}

{#key paying}
	<ReceivePaymentDialog bind:open={payOpen} customerId={paying} />
{/key}
