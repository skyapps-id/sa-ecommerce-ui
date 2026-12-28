<script lang="ts">
	import { goto } from '$app/navigation';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { Button } from '#lib/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ProductForm from '#lib/components/products/ProductForm.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
</script>

<Button href="/products" variant="ghost" size="sm" class="-ml-2 w-fit">
	<ArrowLeftIcon aria-hidden="true" />
	{t().products.title}
</Button>

<PageHeader title={t().products.newTitle} />

<ProductForm onSaved={(p) => goto(`/products/${p.id}`, { replace: true })} />
