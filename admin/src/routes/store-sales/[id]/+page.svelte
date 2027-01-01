<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import StoreSaleEditor from '#lib/components/storesales/StoreSaleEditor.svelte';
	import StoreSaleView from '#lib/components/storesales/StoreSaleView.svelte';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { may } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const ms = $derived(t().storeSales);
	const id = $derived(page.params.id ?? '');
	const saleQ = createQuery(() => ({
		queryKey: ['store-sales', 'detail', id],
		queryFn: () => api.admin.storeSales.get(id)
	}));
	const sale = $derived(saleQ.data);
	const notFound = $derived(saleQ.error instanceof ApiError && saleQ.error.status === 404);
</script>

{#if sale}
	{#key sale.id}
		{#if sale.status === 'draft' && may('store_sale.manage')}
			<StoreSaleEditor {sale} />
		{:else}
			<StoreSaleView {sale} />
		{/if}
	{/key}
{:else}
	<PageHeader title={ms.title} back={{ href: '/store-sales', label: ms.back }} />
	{#if saleQ.isError}
		<p class="text-destructive">{notFound ? ms.notFound : errorMessage(saleQ.error)}</p>
	{:else}
		<Skeleton class="h-64 w-full" />
	{/if}
{/if}
