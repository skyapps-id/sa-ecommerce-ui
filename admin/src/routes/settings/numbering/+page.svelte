<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { NumberFormat } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import NumberFormatDialog from '#lib/components/settings/NumberFormatDialog.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mn = $derived(m.numbering);

	const listQ = createQuery(() => ({
		queryKey: ['settings', 'numbering'],
		queryFn: () => api.admin.settings.numbering()
	}));

	const groups = $derived(
		[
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
					SUPPLIER_PAYMENT: m.nav.supplierPayments,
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
			}
		].map(({ title, docs }) => ({
			title,
			rows: Object.entries(docs).flatMap(([type, name]) => {
				const c = listQ.data?.find((x) => x.doc_type === type);
				return c ? [{ name, c }] : [];
			})
		}))
	);

	let open = $state(false);
	let editing = $state<NumberFormat | null>(null);
	let editingName = $state('');

	function edit(c: NumberFormat, name: string) {
		editing = c;
		editingName = name;
		open = true;
	}
</script>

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
			{#if !listQ.data}
				<TableState cols={5} pending={listQ.isPending} error={listQ.error} empty="" />
			{:else}
				{#each groups as g (g.title)}
					<Table.Row class="bg-muted/40 hover:bg-muted/40">
						<Table.Head
							colspan={5}
							scope="colgroup"
							class="h-9 text-xs font-medium text-muted-foreground"
						>
							{g.title}
						</Table.Head>
					</Table.Row>
					{#each g.rows as { name, c } (c.doc_type)}
						<Table.Row>
							<Table.Cell class="font-medium whitespace-normal">
								{name}
								<p class="text-xs font-normal text-muted-foreground sm:hidden">
									<span class="sr-only">{mn.reset}:</span>
									{mn.resets[c.reset_period]}
								</p>
							</Table.Cell>
							<Table.Cell class="hidden font-mono text-xs text-muted-foreground md:table-cell">
								{c.format}
							</Table.Cell>
							<Table.Cell class="hidden sm:table-cell">{mn.resets[c.reset_period]}</Table.Cell>
							<Table.Cell class="font-mono text-sm break-all whitespace-normal">
								{c.next_preview}
							</Table.Cell>
							<Table.Cell>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="{mn.edit}: {name}"
									title={mn.edit}
									onclick={() => edit(c, name)}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
							</Table.Cell>
						</Table.Row>
					{/each}
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>
<p class="mt-4 text-xs text-muted-foreground">{mn.orderNote}</p>

<NumberFormatDialog bind:open {editing} name={editingName} />
