<script lang="ts">
	import { goto } from '$app/navigation';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import PromotionForm from '#lib/components/promotions/PromotionForm.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mp = $derived(t().promotions);
</script>

<PageHeader back={{ href: '/promotions', label: mp.backToList }} title={mp.newTitle} />

<PromotionForm onSaved={(p) => goto(`/promotions/${p.id}`, { replace: true })} />
