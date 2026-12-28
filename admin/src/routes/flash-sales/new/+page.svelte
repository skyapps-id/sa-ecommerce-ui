<script lang="ts">
	import { goto } from '$app/navigation';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { Button } from '#lib/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import FlashSaleForm from '#lib/components/flashsales/FlashSaleForm.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
</script>

<Button href="/flash-sales" variant="ghost" size="sm" class="-ml-2 w-fit">
	<ArrowLeftIcon aria-hidden="true" />
	{t().flashSales.title}
</Button>

<PageHeader title={t().flashSales.newTitle} />

<FlashSaleForm onSaved={(s) => goto(`/flash-sales/${s.id}`, { replace: true })} />
