<script lang="ts">
	import { page } from '$app/state';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import ReasonDialog from '#lib/components/finance/ReasonDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { itemKey, providerName } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mp = $derived(mf.payouts);
	const id = $derived(page.params.id ?? '');
	let cancelOpen = $state(false);

	const docQ = createQuery(() => ({
		queryKey: ['finance', 'payout', id],
		queryFn: () => api.admin.finance.payouts.get(id)
	}));
	const doc = $derived(docQ.data);

	async function cancel(reason: string) {
		await api.admin.finance.payouts.cancel(id, reason);
		toast.success(mp.cancelled);
		void queryClient.invalidateQueries({ queryKey: ['finance'] });
		void queryClient.invalidateQueries({ queryKey: ['cash'] });
	}
</script>

<PageHeader title={doc?.number ?? mp.number} back={{ href: '/payouts', label: mp.back }}>
	{#snippet actions()}
		{#if doc}
			<Badge variant={doc.status === 'posted' ? 'success' : 'destructive'}>
				{mp.statuses[doc.status]}
			</Badge>
		{/if}
	{/snippet}
</PageHeader>

{#if docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if docQ.isError}
	<p class="text-destructive">{errorMessage(docQ.error)}</p>
{:else if doc}
	{#if doc.cancelled_reason}
		<p class="text-sm text-destructive">{mf.reason}: {doc.cancelled_reason}</p>
	{/if}
	<dl
		class="grid gap-x-4 gap-y-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
	>
		<ViewField label={mp.received} value={formatDate(doc.received_date, locale.current)} />
		<ViewField
			label={mp.into}
			value={doc.cash_account}
			href="/cash-accounts/{doc.cash_account_id}"
		/>
		<ViewField label={mp.reference} value={doc.reference_no} />
		<ViewField label={mf.notes} value={doc.notes} />
	</dl>

	<section class="space-y-3" aria-labelledby="po-items">
		<h2 id="po-items" class="font-semibold">
			{mp.itemsTitle} · {providerName(doc.provider)}
		</h2>
		<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>{mp.order}</Table.Head>
						<Table.Head class="hidden sm:table-cell">{mp.channel}</Table.Head>
						<Table.Head class="text-right">{mf.amount}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each doc.lines as i (itemKey(i))}
						<Table.Row>
							<Table.Cell class="align-top whitespace-normal">
								<a href="/orders/{i.order_no}" class="font-mono hover:underline">{i.order_no}</a>
								{#if i.kind === 'refund'}
									<Badge variant="outline" class="ml-1">{mp.refund}</Badge>
								{/if}
								<p class="text-xs text-muted-foreground">
									{formatDate(i.date, locale.current)}
									<span class="sm:hidden">· {i.channel}</span>
								</p>
							</Table.Cell>
							<Table.Cell class="hidden align-top sm:table-cell">{i.channel}</Table.Cell>
							<Table.Cell class="text-right align-top tabular-nums">
								{formatRupiah(i.amount)}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	</section>

	<DocSummary actions={doc.status === 'posted' && may('cash.void') ? cancelButton : undefined}>
		<dl class="space-y-2 text-sm">
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">{mp.gross} · {mp.items(doc.item_count)}</dt>
				<dd class="tabular-nums">{formatRupiah(doc.gross)}</dd>
			</div>
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">
					{mp.fee}
					{#if doc.fee !== doc.fee_expected}
						<span class="block text-xs">{mp.feeAuto(formatRupiah(doc.fee_expected))}</span>
					{/if}
				</dt>
				<dd class="tabular-nums">{formatRupiah(`-${doc.fee}`)}</dd>
			</div>
			<div class="flex justify-between gap-4 border-t pt-3 text-lg font-bold">
				<dt>{mp.net}</dt>
				<dd class="tabular-nums">{formatRupiah(doc.net)}</dd>
			</div>
		</dl>
	</DocSummary>

	<ReasonDialog
		bind:open={cancelOpen}
		title="{mp.cancel} {doc.number}?"
		body={mp.cancelBody}
		action={mp.cancel}
		onconfirm={cancel}
	/>
{/if}

{#snippet cancelButton()}
	<Button
		variant="ghost"
		class="text-destructive hover:text-destructive"
		onclick={() => (cancelOpen = true)}
	>
		{mp.cancel}
	</Button>
{/snippet}
