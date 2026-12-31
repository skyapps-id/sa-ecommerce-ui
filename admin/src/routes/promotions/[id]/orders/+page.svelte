<script lang="ts">
	import { page as appPage } from '$app/state';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { statusVariant } from '#lib/orders.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mo = $derived(m.promotions.orders);
	const id = $derived(appPage.params.id ?? '');
	let page = $state(1);

	const ordersQ = createQuery(() => ({
		queryKey: ['promotions', 'orders', id, page],
		queryFn: () => api.admin.promotions.orders(id, { page, limit: 20 }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(ordersQ.data?.list ?? []);
	const amount = (v: string) => (Number(v) ? `-${formatRupiah(v)}` : '-');
</script>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mo.order}</Table.Head>
				<Table.Head class="hidden lg:table-cell">{mo.customer}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mo.code}</Table.Head>
				<Table.Head class="text-right">{mo.discount}</Table.Head>
				<Table.Head class="hidden text-right md:table-cell">{mo.shipping}</Table.Head>
				<Table.Head class="hidden text-right sm:table-cell">{mo.total}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{m.common.status}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState cols={7} pending={ordersQ.isPending} error={ordersQ.error} empty={mo.none} />
			{:else}
				{#each rows as o (o.order_no + o.code)}
					<Table.Row class="relative">
						<Table.Cell>
							<a
								href="/orders/{o.order_no}"
								class="font-mono font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{o.order_no}
							</a>
							<p class="text-xs text-muted-foreground">
								{formatDateTime(o.created_at, locale.current)}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden lg:table-cell">{o.customer || mo.guest}</Table.Cell>
						<Table.Cell class="hidden font-mono md:table-cell">{o.code || '-'}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{amount(o.discount)}</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums md:table-cell">
							{amount(o.shipping_discount)}
						</Table.Cell>
						<Table.Cell class="hidden text-right font-medium tabular-nums sm:table-cell">
							{formatRupiah(o.order_total)}
						</Table.Cell>
						<Table.Cell class="hidden sm:table-cell">
							<div class="flex flex-wrap items-center gap-1">
								<Badge variant={statusVariant(o.order_status)}>
									{m.orders.status[o.order_status]}
								</Badge>
								{#if o.is_released}
									<Badge variant="outline" title={mo.releasedHelp}>{mo.released}</Badge>
								{/if}
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<Pager bind:page hasMore={ordersQ.data?.pagination.has_more ?? false} />
