<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { ReceivablePayment } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import ReasonDialog from '#lib/components/finance/ReasonDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ReceivePaymentDialog from '#lib/components/receivables/ReceivePaymentDialog.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { RECEIVABLE_KEYS } from '#lib/receivables.js';
	import { formatDate } from '#lib/stock.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.receivables);
	const mp = $derived(mr.payments);
	const LIMIT = 20;
	const COLS = 5;
	const STATUSES: ReceivablePayment['status'][] = ['posted', 'voided'];

	// A reference to a payment comes here with its number.
	let searchInput = $state(appPage.url.searchParams.get('search') ?? '');
	let search = $state(appPage.url.searchParams.get('search') ?? '');
	let status = $state<ReceivablePayment['status'][]>([]);
	const branch = new Filter(appPage.url.searchParams.get('branch'));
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
		queryKey: ['receivables', 'payments', { search, status, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.receivables.payments.list({
				search: search || undefined,
				status,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	let payOpen = $state(false);
	let shown = $state<ReceivablePayment | null>(null);
	let detailOpen = $state(false);
	let voidOpen = $state(false);
	// The list leaves out which sales were paid.
	const detailQ = createQuery(() => ({
		queryKey: ['receivables', 'payment', shown?.id],
		queryFn: () => api.admin.receivables.payments.get(shown?.id ?? ''),
		enabled: detailOpen && !!shown
	}));

	async function voidPayment(reason: string) {
		if (!shown) return;
		await api.admin.receivables.payments.void(shown.id, reason);
		toast.success(mp.voided);
		for (const key of RECEIVABLE_KEYS) void queryClient.invalidateQueries({ queryKey: [key] });
	}
</script>

<PageHeader title={mp.title} description={mp.description}>
	{#snippet actions()}
		{#if may('receivable.pay')}
			<Button onclick={() => (payOpen = true)}><PlusIcon aria-hidden="true" />{mr.pay.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 xl:flex">
	<div class="relative col-span-full xl:flex-1">
		<label for="rp-search" class="sr-only">{mp.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="rp-search"
			type="search"
			bind:value={searchInput}
			placeholder={mp.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full xl:w-44" />
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: mp.statuses[value] }))}
		label={m.common.status}
		allLabel={mp.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 xl:w-44"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mp.number}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mr.buyer}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{mp.account}</Table.Head>
				<Table.Head class="text-right">{mp.amount}</Table.Head>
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
			{:else}
				{#each rows as p (p.id)}
					<Table.Row class={cn('relative', p.status === 'voided' && 'text-muted-foreground')}>
						<Table.Cell class="whitespace-normal">
							<button
								type="button"
								class="font-mono font-medium after:absolute after:inset-0 hover:underline"
								onclick={() => {
									shown = p;
									detailOpen = true;
								}}
							>
								{p.number}
							</button>
							{#if p.status === 'voided'}
								<Badge variant="destructive" class="ml-1">{mp.statuses.voided}</Badge>
							{/if}
							<p class="text-xs text-muted-foreground">
								{formatDate(p.business_date, locale.current)} · {m.storeSales.methods[p.method]}
							</p>
							<p class="text-xs md:hidden">{p.buyer}</p>
							<BranchName name={p.branch} class="xl:hidden" />
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal md:table-cell">{p.buyer}</Table.Cell>
						<Table.Cell class="hidden whitespace-normal xl:table-cell">{p.branch}</Table.Cell>
						<Table.Cell class="hidden whitespace-normal lg:table-cell">{p.cash_account}</Table.Cell>
						<Table.Cell
							class={cn(
								'text-right font-medium whitespace-nowrap tabular-nums',
								p.status === 'voided' && 'line-through'
							)}
						>
							{formatRupiah(p.amount)}
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
							{search || status.length || branch.id ? mp.noMatch : mp.empty}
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

<ReceivePaymentDialog bind:open={payOpen} />

<Dialog.Root bind:open={detailOpen}>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-md">
		{#if shown}
			<Dialog.Header>
				<Dialog.Title>{mp.detail(shown.number)}</Dialog.Title>
				<Dialog.Description>
					{formatDate(shown.business_date, locale.current)} · {shown.branch}
				</Dialog.Description>
			</Dialog.Header>
			<dl class="space-y-1.5 text-sm">
				<div class="flex justify-between gap-3">
					<dt class="text-muted-foreground">{mr.buyer}</dt>
					<dd class="text-right">
						<a href="/receivables/{shown.buyer_id}" class="font-medium hover:underline">
							{shown.buyer}
						</a>
					</dd>
				</div>
				{@render line(mp.account, `${m.storeSales.methods[shown.method]} · ${shown.cash_account}`)}
				{#if shown.reference}{@render line(mr.pay.reference, shown.reference)}{/if}
				{#if shown.notes}{@render line(mr.pay.notes, shown.notes)}{/if}
				{#if shown.created_name}{@render line(mp.createdBy, shown.created_name)}{/if}
				<div class="flex justify-between gap-3 border-t pt-2 text-base font-semibold">
					<dt>{mp.amount}</dt>
					<dd class="tabular-nums">{formatRupiah(shown.amount)}</dd>
				</div>
			</dl>
			<div class="space-y-1">
				<h3 class="text-sm font-medium">{mr.pay.allocations}</h3>
				{#if detailQ.isError}
					<p class="text-sm text-destructive">{errorMessage(detailQ.error)}</p>
				{:else if !detailQ.data}
					<Skeleton class="h-9 w-full" />
				{:else}
					<ul class="divide-y text-sm">
						{#each detailQ.data.allocations as a (a.store_sale_id)}
							<li class="flex justify-between gap-3 py-1.5">
								{#if canOpen(`/store-sales/${a.store_sale_id}`)}
									<a href="/store-sales/{a.store_sale_id}" class="font-mono hover:underline">
										{a.number}
									</a>
								{:else}
									<span class="font-mono">{a.number}</span>
								{/if}
								<span class="tabular-nums">{formatRupiah(a.amount)}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
			{#if shown.status === 'voided'}
				<p class="text-sm text-destructive">{mp.statuses.voided}: {shown.void_reason}</p>
			{:else if may('receivable.manage')}
				<Dialog.Footer>
					<Button
						variant="ghost"
						class="text-destructive hover:text-destructive"
						onclick={() => {
							detailOpen = false;
							voidOpen = true;
						}}
					>
						{mp.void}
					</Button>
				</Dialog.Footer>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
<ReasonDialog
	bind:open={voidOpen}
	title={mp.voidTitle}
	body={mp.voidBody}
	action={mp.void}
	onconfirm={voidPayment}
/>

{#snippet line(label: string, value: string)}
	<div class="flex justify-between gap-3">
		<dt class="shrink-0 text-muted-foreground">{label}</dt>
		<dd class="text-right wrap-anywhere">{value}</dd>
	</div>
{/snippet}
