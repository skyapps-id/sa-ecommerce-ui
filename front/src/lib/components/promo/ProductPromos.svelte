<script lang="ts">
	import { promotionReward, type PublicPromotion } from '@sa-ecommerce/api';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import PromoIcon from './PromoIcon.svelte';
	import PromoTicket from './PromoTicket.svelte';

	let { promotions }: { promotions: PublicPromotion[] } = $props();
	const m = $derived(t().vouchers);
	const SHOWN = 2;
	let open = $state(false);
</script>

<button
	type="button"
	onclick={() => (open = true)}
	aria-label={m.productOpen}
	class="mt-4 flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-dashed border-primary/40 bg-secondary/50 px-3 py-2 text-left text-sm transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
>
	<span class="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-1">
		{#each promotions.slice(0, SHOWN) as p (p.id + p.code)}
			<span class="inline-flex items-center gap-1.5 font-medium text-primary">
				<PromoIcon reward={p.reward} class="size-4 shrink-0" />{promotionReward(p, currentLocale())}
			</span>
		{/each}
		{#if promotions.length > SHOWN}
			<span class="text-muted-foreground">+{promotions.length - SHOWN}</span>
		{/if}
	</span>
	<ChevronRightIcon class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
</button>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)]"
		closeLabel={t().addresses.close}
	>
		<Dialog.Header><Dialog.Title>{m.productTitle}</Dialog.Title></Dialog.Header>
		<ul class="-mx-1 space-y-3 overflow-y-auto px-1 pb-1">
			{#each promotions as p (p.id + p.code)}
				<li class="grid"><PromoTicket promotion={p} /></li>
			{/each}
		</ul>
	</Dialog.Content>
</Dialog.Root>
