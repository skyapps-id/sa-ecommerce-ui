<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchName from '#lib/components/BranchName.svelte';
	import { apiIn, errorMessage } from '@sa-ecommerce/ui/api.js';
	import type { StockTarget } from '#lib/products.js';
	import { expiryState, formatDate, formatQty, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		variant: StockTarget | null;
		/** Days ahead that count as "expiring soon". */
		warningDays?: number;
		/** Whose stock; without it the branch chosen at the top. */
		branch?: string;
	}

	let { open = $bindable(), variant, warningDays = 90, branch }: Props = $props();
	const m = $derived(t());
	const mi = $derived(m.inventory);

	const batchesQ = createQuery(() => ({
		queryKey: ['inventory', 'batches', variant?.id, { branch }],
		queryFn: () => apiIn(branch).admin.inventory.batches(variant!.id),
		enabled: open && !!variant
	}));
	const today = todayJakarta();
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>{variant ? mi.batchesOf(variant.label) : mi.batches}</Dialog.Title>
		</Dialog.Header>
		{#if batchesQ.isPending}
			<Skeleton class="h-24 w-full" />
		{:else if batchesQ.isError}
			<p class="text-destructive">{errorMessage(batchesQ.error)}</p>
		{:else if !batchesQ.data?.length}
			<p class="py-6 text-center text-muted-foreground">{mi.batchesEmpty}</p>
		{:else}
			<div class="max-h-[60vh] overflow-y-auto rounded-lg border">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>{m.stock.batch}</Table.Head>
							<Table.Head>{m.stock.warehouse}</Table.Head>
							<Table.Head>{m.stock.expiry}</Table.Head>
							<Table.Head class="text-right">{mi.onHand}</Table.Head>
							<Table.Head class="hidden text-right sm:table-cell">{mi.reserved}</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each batchesQ.data as b (b.id)}
							<Table.Row>
								<Table.Cell class="font-mono">{b.batch_code}</Table.Cell>
								<Table.Cell>{b.warehouse_name}<BranchName name={b.branch} /></Table.Cell>
								<Table.Cell>
									<span class="flex flex-wrap items-center gap-2">
										{formatDate(b.expiry_date, locale.current)}
										{#if b.expired || expiryState(b.expiry_date, today, 0) === 'expired'}
											<Badge variant="destructive">{mi.batchExpired}</Badge>
										{:else if expiryState(b.expiry_date, today, warningDays) === 'soon'}
											<Badge variant="warning">{mi.expiring}</Badge>
										{/if}
									</span>
								</Table.Cell>
								<Table.Cell class="text-right tabular-nums">
									{formatQty(b.on_hand, locale.current)}
									{variant?.unitCode ?? ''}
								</Table.Cell>
								<Table.Cell
									class="hidden text-right text-muted-foreground tabular-nums sm:table-cell"
								>
									{formatQty(b.reserved, locale.current)}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
