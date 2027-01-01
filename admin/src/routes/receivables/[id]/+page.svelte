<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import CustomerDialog from '#lib/components/customers/CustomerDialog.svelte';
	import ReceivePaymentDialog from '#lib/components/receivables/ReceivePaymentDialog.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { daysBetween } from '#lib/receivables.js';
	import { formatDate, todayJakarta } from '#lib/stock.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mr = $derived(m.receivables);
	const mc = $derived(m.customers);
	const ms = $derived(m.storeSales);
	const id = $derived(page.params.id ?? '');
	const today = todayJakarta();

	const debtQ = createQuery(() => ({
		queryKey: ['receivables', 'debt', id],
		queryFn: () => api.admin.receivables.debt(id)
	}));
	const paymentsQ = createQuery(() => ({
		queryKey: ['receivables', 'payments', { customer: id, latest: true }],
		queryFn: () => api.admin.receivables.payments.list({ customer_id: id, limit: 10 })
	}));
	const customer = $derived(debtQ.data?.customer);
	const sales = $derived(debtQ.data?.sales ?? []);
	const payments = $derived(paymentsQ.data?.list ?? []);

	let payOpen = $state(false);
	let editOpen = $state(false);
</script>

<PageHeader title={customer?.name ?? mr.title} back={{ href: '/receivables', label: mr.back }}>
	{#snippet actions()}
		{#if customer && may('receivable.manage')}
			<Button variant="outline" onclick={() => (editOpen = true)}>
				<PencilIcon aria-hidden="true" />{mc.editTitle}
			</Button>
		{/if}
		{#if sales.length && may('receivable.pay')}
			<Button onclick={() => (payOpen = true)}>{mr.pay.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if debtQ.isError}
	<p class="text-destructive">{errorMessage(debtQ.error)}</p>
{:else if !customer}
	<Skeleton class="h-64 w-full" />
{:else}
	<div class="space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mr.customer}>
			{#if !customer.credit_allowed}<Badge variant="muted" class="mb-3">{ms.noCredit}</Badge>{/if}
			<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<ViewField label={mr.debt} value={formatRupiah(customer.owed)} class="font-semibold" />
				<ViewField
					label={mc.limit}
					value={customer.credit_limit ? formatRupiah(customer.credit_limit) : mc.noLimit}
				/>
				<ViewField label={mc.phone} value={customer.phone} />
				<ViewField label={mc.address} value={customer.address} />
				{#if customer.notes}
					<ViewField label={mc.notes} value={customer.notes} wrapClass="sm:col-span-full" />
				{/if}
			</dl>
		</section>

		<section class="space-y-2" aria-labelledby="open-title">
			<h2 id="open-title" class="font-semibold">{mr.openSales}</h2>
			<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>{mr.payments.number}</Table.Head>
							<Table.Head class="hidden xl:table-cell">{m.branches.branch}</Table.Head>
							<Table.Head class="hidden md:table-cell">{m.storeSales.date}</Table.Head>
							<Table.Head class="hidden sm:table-cell">{mr.dueDate}</Table.Head>
							<Table.Head class="hidden text-right md:table-cell">{m.storeSales.total}</Table.Head>
							<Table.Head class="text-right">{mr.owed}</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each sales as s (s.id)}
							{const late = $derived(daysBetween(s.due_date, today))}
							<Table.Row>
								<Table.Cell class="whitespace-normal">
									{#if canOpen(`/store-sales/${s.id}`)}
										<a href="/store-sales/{s.id}" class="font-mono font-medium hover:underline">
											{s.number}
										</a>
									{:else}
										<span class="font-mono font-medium">{s.number}</span>
									{/if}
									<p class="text-xs text-muted-foreground sm:hidden">
										{mr.dueDate}
										{formatDate(s.due_date, locale.current)}
									</p>
									{#if late > 0}
										<p class="text-xs text-destructive sm:hidden">{mr.lateN(late)}</p>
									{/if}
									<BranchName name={s.branch} class="xl:hidden" />
								</Table.Cell>
								<Table.Cell class="hidden xl:table-cell">{s.branch}</Table.Cell>
								<Table.Cell class="hidden md:table-cell">
									{formatDate(s.business_date, locale.current)}
								</Table.Cell>
								<Table.Cell class="hidden sm:table-cell">
									{formatDate(s.due_date, locale.current)}
									{#if late > 0}<p class="text-xs text-destructive">{mr.lateN(late)}</p>{/if}
								</Table.Cell>
								<Table.Cell class="hidden text-right tabular-nums md:table-cell">
									{formatRupiah(s.total_amount)}
								</Table.Cell>
								<Table.Cell class="text-right font-medium tabular-nums">
									{formatRupiah(s.owed_amount)}
								</Table.Cell>
							</Table.Row>
						{:else}
							<Table.Row>
								<Table.Cell colspan={6} class="py-10 text-center text-muted-foreground">
									{mr.noOpenSales}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		</section>

		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-labelledby="paid-title">
			<div class="flex items-center justify-between gap-2">
				<h2 id="paid-title" class="font-semibold">{mr.history}</h2>
				{#if paymentsQ.data?.pagination.has_more}
					<a
						href="/receivables?tab=payments&search={encodeURIComponent(customer.name)}"
						class="text-sm font-medium text-primary hover:underline"
					>
						{mr.allPayments}
					</a>
				{/if}
			</div>
			{#if paymentsQ.isError}
				<p class="mt-2 text-sm text-destructive">{errorMessage(paymentsQ.error)}</p>
			{:else if paymentsQ.isPending}
				<Skeleton class="mt-2 h-16 w-full" />
			{:else}
				<ul class="mt-2 divide-y text-sm">
					{#each payments as p (p.id)}
						<li class="flex items-start justify-between gap-3 py-2.5">
							<div class="min-w-0">
								<a
									href="/receivables?tab=payments&search={encodeURIComponent(p.number)}"
									class="font-mono font-medium hover:underline"
								>
									{p.number}
								</a>
								{#if p.status === 'voided'}
									<Badge variant="destructive" class="ml-1">{mr.payments.statuses.voided}</Badge>
								{/if}
								<p class="text-xs text-muted-foreground">
									{formatDate(p.business_date, locale.current)} · {m.storeSales.methods[p.method]} · {p.cash_account}
								</p>
							</div>
							<span
								class={cn(
									'tabular-nums',
									p.status === 'voided' && 'text-muted-foreground line-through'
								)}
							>
								{formatRupiah(p.amount)}
							</span>
						</li>
					{:else}
						<li class="py-2 text-muted-foreground">{mr.payments.empty}</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
	<CustomerDialog bind:open={editOpen} editing={customer} />
{/if}
<ReceivePaymentDialog bind:open={payOpen} customerId={id} />
