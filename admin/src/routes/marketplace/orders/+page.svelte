<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import ListingList from '#lib/components/marketplace/ListingList.svelte';
	import NoShop from '#lib/components/marketplace/NoShop.svelte';
	import OrderList from '#lib/components/marketplace/OrderList.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mo = $derived(t().marketplace.orders);
	const mp = $derived(t().marketplace.products);

	const shopsQ = createQuery(() => ({
		queryKey: ['marketplace', 'shops'],
		queryFn: () => api.admin.marketplace.shops()
	}));
	const unmapped = $derived((shopsQ.data ?? []).reduce((n, s) => n + s.unmapped, 0));

	const products = $derived(page.url.searchParams.get('tab') === 'products');
	const tabs = $derived([
		{ href: '/marketplace/orders', label: mo.tab, current: !products },
		{
			href: '/marketplace/orders?tab=products',
			label: unmapped ? `${mp.tab} (${unmapped})` : mp.tab,
			current: products
		}
	]);
</script>

<PageHeader title={mo.title} description={products ? mp.description : mo.description} />

{#if shopsQ.data && !shopsQ.data.length}
	<NoShop />
{:else}
	<SubTabs label={mo.title} {tabs} />
	{#if products}<ListingList />{:else}<OrderList />{/if}
{/if}
