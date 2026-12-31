<script lang="ts">
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import CourierChoice from '#lib/components/settings/CourierChoice.svelte';
	import ProviderCards from '#lib/components/settings/ProviderCards.svelte';
	import ShippingRoutes from '#lib/components/settings/ShippingRoutes.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mb = $derived(m.branches);
</script>

<!-- What every branch shares; the rest is on the page of the branch. -->
<div class="space-y-6">
	<div class="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-5 py-4 sm:px-6">
		<Building2Icon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
		<p class="min-w-0 flex-1 basis-60 text-sm">{mb.perBranch}</p>
		<Button variant="outline" size="sm" href="/branches">{mb.openBranches}</Button>
	</div>
	{#if may('integration.manage')}
		<ProviderCards kind="shipping" />
		<ShippingRoutes />
	{/if}
	<CourierChoice />
</div>
