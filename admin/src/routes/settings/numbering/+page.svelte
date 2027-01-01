<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { NumberFormat } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import NumberFormatDialog from '#lib/components/settings/NumberFormatDialog.svelte';
	import OrderNumberDialog from '#lib/components/settings/OrderNumberDialog.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { renderOrderNumber } from '#lib/numbering.js';
	import { todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mn = $derived(m.numbering);

	const listQ = createQuery(() => ({
		queryKey: ['settings', 'numbering'],
		queryFn: () => api.admin.settings.numbering()
	}));

	const orderQ = createQuery(() => ({
		queryKey: ['settings', 'order-number'],
		queryFn: () => api.admin.settings.orderNumber()
	}));

	const groups = $derived(
		[
			{
				title: m.nav.sales,
				docs: {
					SALES_INVOICE: mn.invoice,
					STORE_SALE: m.nav.storeSales,
					STORE_SALE_RETURN: m.storeSales.returns,
					RECEIVABLE_PAYMENT: m.receivables.payments.title,
					DELIVERY_TRIP: mn.trip
				}
			},
			{
				title: m.nav.inventory,
				docs: {
					STOCK_ADJUSTMENT: m.nav.stockAdjustments,
					STOCK_OPNAME: m.nav.stockOpnames,
					STOCK_TRANSFER: m.nav.stockTransfers
				}
			},
			{
				title: m.nav.purchasing,
				docs: {
					PURCHASE: mn.purchase,
					PURCHASE_RETURN: m.nav.purchaseReturns,
					SUPPLIER_PAYMENT: m.supplierPayments.title,
					SUPPLIER: mn.supplierCode
				}
			},
			{
				title: m.nav.finance,
				docs: {
					CASH_TX: m.nav.cashTransactions,
					CLEARING_SETTLEMENT: m.nav.payouts,
					BANK_RECONCILIATION: m.nav.reconciliations
				}
			},
			{ title: m.nav.accounting, docs: { JOURNAL: m.nav.journals } }
		].map(({ title, docs }) => ({
			title,
			rows: Object.entries(docs).flatMap(([type, name]) => {
				const c = listQ.data?.find((x) => x.doc_type === type);
				return c ? [{ name, c }] : [];
			})
		}))
	);

	let orderOpen = $state(false);
	let open = $state(false);
	let editing = $state<NumberFormat | null>(null);
	let editingName = $state('');

	function edit(c: NumberFormat, name: string) {
		editing = c;
		editingName = name;
		open = true;
	}
</script>

{#snippet group(title: string)}
	<Table.Row class="bg-muted/40 hover:bg-muted/40">
		<Table.Head colspan={5} scope="colgroup" class="h-9 text-xs font-medium text-muted-foreground">
			{title}
		</Table.Head>
	</Table.Row>
{/snippet}

{#snippet row(name: string, format: string, reset: string, next: string, onclick: () => void)}
	<Table.Row>
		<Table.Cell class="font-medium whitespace-normal">
			{name}
			<p class="text-xs font-normal text-muted-foreground sm:hidden">
				<span class="sr-only">{mn.reset}:</span>
				{reset}
			</p>
		</Table.Cell>
		<Table.Cell class="hidden font-mono text-xs text-muted-foreground md:table-cell">
			{format}
		</Table.Cell>
		<Table.Cell class="hidden sm:table-cell">{reset}</Table.Cell>
		<Table.Cell class="font-mono text-sm break-all whitespace-normal">
			{next}
		</Table.Cell>
		<Table.Cell>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="{mn.edit}: {name}"
				title={mn.edit}
				{onclick}
			>
				<PencilIcon aria-hidden="true" />
			</Button>
		</Table.Cell>
	</Table.Row>
{/snippet}

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mn.document}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mn.format}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mn.reset}</Table.Head>
				<Table.Head>{mn.next}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if !listQ.data || !orderQ.data}
				<TableState
					cols={5}
					pending={listQ.isPending || orderQ.isPending}
					error={listQ.error ?? orderQ.error}
					empty=""
				/>
			{:else}
				{@render group(m.nav.sales)}
				{@render row(
					mn.onlineOrder,
					orderQ.data.format,
					mn.tokens['{RAND}'],
					renderOrderNumber(orderQ.data, todayJakarta()),
					() => (orderOpen = true)
				)}
				{#each groups as g (g.title)}
					{#if g.title !== m.nav.sales}{@render group(g.title)}{/if}
					{#each g.rows as { name, c } (c.doc_type)}
						{@render row(name, c.format, mn.resets[c.reset_period], c.next_preview, () =>
							edit(c, name)
						)}
					{/each}
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<OrderNumberDialog bind:open={orderOpen} editing={orderQ.data ?? null} />
<NumberFormatDialog bind:open {editing} name={editingName} />
