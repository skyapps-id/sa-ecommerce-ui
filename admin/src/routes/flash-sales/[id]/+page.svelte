<script lang="ts">
	import { page } from '$app/state';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import FlashSaleForm from '#lib/components/flashsales/FlashSaleForm.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { soldPercent } from '#lib/flashsales.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const mf = $derived(t().flashSales);
	const id = $derived(page.params.id ?? '');
	const queryClient = useQueryClient();

	const saleQ = createQuery(() => ({
		queryKey: ['flash-sales', 'detail', id],
		queryFn: () => api.admin.flashSales.get(id)
	}));
	const sale = $derived(saleQ.data);
</script>

{#if saleQ.isPending}
	<Skeleton class="h-8 w-64" />
	<Skeleton class="h-96 w-full" />
{:else if saleQ.isError}
	<div class="rounded-lg border py-10 text-center">
		<p class="text-destructive">{errorMessage(saleQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/flash-sales">{mf.backToList}</Button>
	</div>
{:else if sale}
	<PageHeader
		back={{ href: '/flash-sales', label: mf.title }}
		title={sale.title}
		description={`${formatDateTime(sale.starts_at, locale.current)} – ${formatDateTime(sale.ends_at, locale.current)}`}
	>
		{#snippet actions()}
			<Badge
				variant={sale.status === 'live'
					? 'success'
					: sale.status === 'scheduled'
						? 'warning'
						: 'muted'}
			>
				{mf.status[sale.status]}
			</Badge>
			{#if sale.sold > 0}
				<span class="text-sm text-muted-foreground">
					{mf.soldOf(sale.sold, sale.quota)} ({soldPercent(sale.sold, sale.quota)}%)
				</span>
			{/if}
		{/snippet}
	</PageHeader>

	<FlashSaleForm
		{sale}
		onSaved={(saved) => queryClient.setQueryData(['flash-sales', 'detail', id], saved)}
	/>
{/if}
