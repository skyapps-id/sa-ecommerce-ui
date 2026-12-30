<script lang="ts">
	import { formatRupiah, promotionReward, type CartPromotions } from '@sa-ecommerce/api';
	import { hintProgress } from '#lib/promotions.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import PromoIcon from './PromoIcon.svelte';

	let { promotions: p }: { promotions: CartPromotions } = $props();
	const m = $derived(t().vouchers);
	const reward = $derived(p.hint ? promotionReward(p.hint, currentLocale()) : '');
	const progress = $derived(p.hint ? hintProgress(p.hint) : null);
</script>

<!-- What the cart already earned on delivery, and the promo it is closest to. -->
<div class="space-y-2">
	{#if p.free_shipping}
		<p class="flex items-start gap-2 rounded-lg bg-primary/10 p-3 text-sm text-primary">
			<PromoIcon reward="free_shipping" class="mt-0.5 size-4 shrink-0" />
			{p.free_shipping.max_discount
				? m.freeShippingMax(formatRupiah(p.free_shipping.max_discount))
				: m.freeShipping}
		</p>
	{/if}
	{#if p.hint}
		<div class="rounded-lg bg-secondary/60 p-3 text-sm">
			<p class="flex items-start gap-2">
				<PromoIcon reward={p.hint.reward} class="mt-0.5 size-4 shrink-0 text-primary" />
				<span>
					{p.hint.missing_quantity
						? m.moreItems(p.hint.missing_quantity, reward)
						: m.more(formatRupiah(p.hint.missing_amount), reward)}
				</span>
			</p>
			{#if progress !== null}
				<span
					class="mt-2 block h-1.5 overflow-hidden rounded-full bg-primary/15"
					aria-hidden="true"
				>
					<span class="block h-full rounded-full bg-primary" style:width="{progress}%"></span>
				</span>
			{/if}
		</div>
	{/if}
</div>
