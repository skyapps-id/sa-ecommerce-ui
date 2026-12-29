<script lang="ts">
	import { goto } from '$app/navigation';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ProductForm from '#lib/components/products/ProductForm.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
</script>

<PageHeader back={{ href: '/products', label: t().products.title }} title={t().products.newTitle} />

<ProductForm onSaved={(p) => goto(`/products/${p.id}`, { replace: true })} />
