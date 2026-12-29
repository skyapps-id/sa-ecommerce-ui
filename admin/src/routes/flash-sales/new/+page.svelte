<script lang="ts">
	import { goto } from '$app/navigation';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import FlashSaleForm from '#lib/components/flashsales/FlashSaleForm.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
</script>

<PageHeader
	back={{ href: '/flash-sales', label: t().flashSales.title }}
	title={t().flashSales.newTitle}
/>

<FlashSaleForm onSaved={(s) => goto(`/flash-sales/${s.id}`, { replace: true })} />
