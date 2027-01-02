<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import OrderView from '#lib/components/marketplace/OrderView.svelte';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mo = $derived(t().marketplace.orders);
	const id = $derived(page.params.id ?? '');
	const orderQ = createQuery(() => ({
		queryKey: ['marketplace', 'order', id],
		queryFn: () => api.admin.marketplace.order(id),
		refetchInterval: 20_000
	}));
	const notFound = $derived(orderQ.error instanceof ApiError && orderQ.error.status === 404);
</script>

{#if orderQ.data}
	{#key orderQ.data.id}<OrderView order={orderQ.data} />{/key}
{:else}
	<PageHeader title={mo.title} back={{ href: '/marketplace/orders', label: mo.back }} />
	{#if orderQ.isError}
		<p class="text-destructive">{notFound ? mo.notFound : errorMessage(orderQ.error)}</p>
	{:else}
		<Skeleton class="h-64 w-full" />
	{/if}
{/if}
