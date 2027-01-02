<script lang="ts">
	import StoreIcon from '@lucide/svelte/icons/store';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { canOpen } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mo = $derived(t().marketplace.orders);
</script>

<!-- In place of a list that cannot have anything yet. -->
<div class="rounded-xl border border-dashed p-10 text-center">
	<StoreIcon class="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
	<p class="mt-3">{mo.noShop}</p>
	{#if canOpen('/settings/shopee')}
		<Button href="/settings/shopee" class="mt-4">{mo.openSettings}</Button>
	{/if}
</div>
