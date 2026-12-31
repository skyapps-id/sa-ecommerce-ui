<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { page } from '$app/state';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import TripEditor from '#lib/components/delivery/TripEditor.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';

	const id = $derived(page.params.id ?? '');
	const tripQ = createQuery(() => ({
		queryKey: ['trips', 'detail', id],
		queryFn: () => api.admin.delivery.get(id)
	}));
</script>

{#if tripQ.isPending}
	<Skeleton class="h-96 w-full rounded-xl" />
{:else if tripQ.isError}
	<p class="py-10 text-center text-destructive">{errorMessage(tripQ.error)}</p>
{:else}
	{#key tripQ.data.id}<TripEditor trip={tripQ.data} />{/key}
{/if}
