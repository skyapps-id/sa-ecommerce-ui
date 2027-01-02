<script lang="ts">
	import { onMount } from 'svelte';
	import { createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import KeysCard from '#lib/components/marketplace/KeysCard.svelte';
	import ShopsCard from '#lib/components/marketplace/ShopsCard.svelte';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const ms = $derived(m.marketplace.settings);

	const appQ = createQuery(() => ({
		queryKey: ['marketplace', 'app'],
		queryFn: () => api.admin.marketplace.app()
	}));
	const shopsQ = createQuery(() => ({
		queryKey: ['marketplace', 'shops'],
		queryFn: () => api.admin.marketplace.shops()
	}));
	const connected = $derived((shopsQ.data ?? []).some((s) => s.status !== 'disconnected'));

	/** Back from Shopee: how it went stays on the page when it failed. */
	let failure = $state('');
	onMount(() => {
		const q = page.url.searchParams;
		const code = q.get('failed');
		if (q.has('connected')) toast.success(ms.connectedToast);
		if (code) {
			failure =
				code === 'FORBIDDEN'
					? ms.failedExpired
					: errorMessage(new ApiError(0, code, code, { reason: q.get('reason') ?? '' }));
		}
		if (q.size) void goto('/settings/shopee', { replaceState: true });
	});
</script>

{#if failure}
	<div class="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm" role="alert">
		<p class="font-medium text-destructive">{ms.failed}</p>
		<p class="mt-0.5 wrap-anywhere">{failure}</p>
	</div>
{/if}

{#if appQ.error}
	<div class="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(appQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => appQ.refetch()}>{m.common.retry}</Button>
	</div>
{:else if !appQ.data}
	<div class="space-y-6">
		{#each { length: 2 }, i (i)}<Skeleton class="h-48 w-full rounded-xl" />{/each}
	</div>
{:else}
	<!-- First what comes first: the keys until they are there, then the shops. -->
	<div class="flex flex-col gap-6">
		<div class={appQ.data.configured ? 'order-2' : ''}>
			<KeysCard app={appQ.data} {connected} />
		</div>
		<ShopsCard app={appQ.data} />
	</div>
{/if}
