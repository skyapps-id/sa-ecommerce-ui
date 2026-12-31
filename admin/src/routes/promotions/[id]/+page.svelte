<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import PromotionForm from '#lib/components/promotions/PromotionForm.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';

	const id = $derived(page.params.id ?? '');
	// The layout shows loading and errors.
	const promotionQ = createQuery(() => ({
		queryKey: ['promotions', 'detail', id],
		queryFn: () => api.admin.promotions.get(id)
	}));
</script>

{#if promotionQ.data}<PromotionForm promotion={promotionQ.data} />{/if}
