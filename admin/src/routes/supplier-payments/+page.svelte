<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { SupplierPayment } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import PayDialog from '#lib/components/purchasing/PayDialog.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.supplierPayments);
	const mp = $derived(m.purchasing);
	const LIMIT = 20;
	const COLS = 6;
	const STATUSES: SupplierPayment['status'][] = ['posted', 'voided'];
	const focus = $derived(appPage.url.searchParams.get('focus') ?? '');

	let searchInput = $state('');
	let search = $state('');
	let supplierId = $state('');
	let status = $state<SupplierPayment['status'][]>([]);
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

	const suppliersQ = createQuery(() => ({
		queryKey: ['purchasing', 'suppliers', 'all'],
		queryFn: () => api.admin.purchasing.suppliers.list({ limit: 100 })
	}));
	const listQ = createQuery(() => ({
		queryKey: ['purchasing', 'payments', { search, status, supplierId, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.purchasing.payments.list({
				search: search || undefined,
				status,
				supplier_id: supplierId || undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	// A payment linked from elsewhere may be on an older page: fetch it on its own.
	const focusQ = createQuery(() => ({
		queryKey: ['purchasing', 'payment', focus],
		queryFn: () => api.admin.purchasing.payments.get(focus),
		enabled: !!focus && !listQ.isPending && !rows.some((r) => r.id === focus)
	}));
	const shown = $derived(
		focusQ.data &&
			!rows.some((r) => r.id === focusQ.data.id) &&
			page === 1 &&
			!search &&
			!status.length &&
			!supplierId &&
			!branch.param
			? [focusQ.data, ...rows]
			: rows
	);

	let payOpen = $state(false);
	let voiding = $state<SupplierPayment | null>(null);
	let reason = $state('');
	let busy = $state(false);

	async function voidPayment(e: SubmitEvent) {
		e.preventDefault();
		if (!voiding) return;
		busy = true;
		try {
			await api.admin.purchasing.payments.void(voiding.id, reason.trim());
			toast.success(ms.voided);
			void queryClient.invalidateQueries({ queryKey: ['purchasing'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			voiding = null;
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={ms.title} description={ms.description}>
	{#snippet actions()}
		{#if may('purchase.pay')}
			<Button onclick={() => (payOpen = true)}><PlusIcon aria-hidden="true" />{ms.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:flex">
	<div class="relative col-span-full xl:flex-1">
		<label for="sp-search" class="sr-only">{m.stockDocs.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="sp-search"
			type="search"
			bind:value={searchInput}
			placeholder={m.stockDocs.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full xl:w-44" />
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: ms.statuses[value] }))}
		label={m.common.status}
		allLabel={mp.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 xl:w-44"
	/>
	<label for="sp-supplier" class="sr-only">{ms.supplier}</label>
	<select
		id="sp-supplier"
		bind:value={supplierId}
		onchange={() => (page = 1)}
		class={cn(nativeSelect, 'w-full min-w-0 truncate max-md:col-span-full xl:w-52')}
	>
		<option value="">{mp.allSuppliers}</option>
		{#each suppliersQ.data?.list ?? [] as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
	</select>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{ms.number}</Table.Head>
				<Table.Head class="hidden md:table-cell">{ms.supplier}</Table.Head>
				<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{ms.allocations}</Table.Head>
				<Table.Head class="text-right">{ms.amount}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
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
			{:else if shown.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{search || status.length || supplierId ? ms.noMatch : ms.empty}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each shown as p (p.id)}
					<Table.Row
						class={cn(
							p.id === focus && 'bg-primary/5',
							p.status === 'voided' && 'text-muted-foreground'
						)}
					>
						<Table.Cell class="align-top whitespace-normal">
							<span class="font-mono font-medium">{p.number}</span>
							{#if p.status === 'voided'}
								<Badge variant="destructive" class="ml-1">{ms.statuses.voided}</Badge>
							{/if}
							<p class="text-xs text-muted-foreground">
								{formatDate(p.business_date, locale.current)} · {mp.methods[
									p.method
								]}{p.cash_account ? ` · ${p.cash_account}` : ''}
							</p>
							{#if p.reference}
								<p class="text-xs text-muted-foreground">{ms.reference}: {p.reference}</p>
							{/if}
							<BranchName name={p.branch || m.branches.several} class="xl:hidden" />
							<p class="text-xs md:hidden">{p.supplier}</p>
							{#if p.void_reason}<p class="text-xs text-destructive">{p.void_reason}</p>{/if}
						</Table.Cell>
						<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
							{p.supplier}
						</Table.Cell>
						<Table.Cell class="hidden align-top whitespace-normal xl:table-cell">
							{p.branch || m.branches.several}
						</Table.Cell>
						<Table.Cell class="hidden align-top whitespace-normal lg:table-cell">
							<ul class="space-y-0.5 text-xs">
								{#each p.allocations as a (a.purchase_id)}
									<li>
										<a href="/purchases/{a.purchase_id}" class="font-mono hover:underline">
											{a.number}
										</a>
										<span class="text-muted-foreground">· {formatRupiah(a.amount)}</span>
									</li>
								{/each}
							</ul>
						</Table.Cell>
						<Table.Cell
							class={cn(
								'text-right align-top font-medium whitespace-nowrap tabular-nums',
								p.status === 'voided' && 'line-through'
							)}
						>
							{formatRupiah(p.amount)}
						</Table.Cell>
						<Table.Cell class="align-top">
							{#if p.status === 'posted' && p.method !== 'return' && may('purchase.void')}
								<Button
									variant="ghost"
									size="sm"
									class="text-destructive hover:text-destructive"
									onclick={() => {
										reason = '';
										voiding = p;
									}}
								>
									{ms.void}
								</Button>
							{/if}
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

<PayDialog bind:open={payOpen} branch={branch.id} />

<Dialog.Root open={!!voiding} onOpenChange={(v) => !v && (voiding = null)}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{ms.voidTitle}</Dialog.Title>
			<Dialog.Description>{ms.voidBody}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={voidPayment}>
			<div class="space-y-1.5">
				<Label for="sp-reason">{mp.voidReason}</Label>
				<Textarea id="sp-reason" bind:value={reason} rows={2} maxlength={500} required />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (voiding = null)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" disabled={busy || !reason.trim()}>
					{ms.void}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
