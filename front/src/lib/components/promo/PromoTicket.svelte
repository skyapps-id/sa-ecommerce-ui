<script lang="ts">
	import type { Snippet } from 'svelte';
	import { promotionReward, promotionTerms, type PublicPromotion } from '@sa-ecommerce/api';
	import CopyButton from '#lib/components/order/CopyButton.svelte';
	import { formatDate } from '#lib/format.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import PromoIcon from './PromoIcon.svelte';

	interface Props {
		promotion: PublicPromotion;
		/** In place of the code and its copy button. */
		action?: Snippet;
	}

	let { promotion: p, action }: Props = $props();
	const m = $derived(t().vouchers);
	const locale = $derived(currentLocale());
	const reward = $derived(promotionReward(p, locale));
	const terms = $derived(promotionTerms(p, locale));
</script>

<!-- A ticket: the reward leads, the code tears off below. -->
<div class="flex min-w-0 flex-col rounded-xl border bg-card shadow-xs">
	<div class="flex flex-1 gap-3 p-4">
		<span
			class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"
		>
			<PromoIcon reward={p.reward} class="size-6" />
		</span>
		<div class="min-w-0 flex-1">
			<p class="font-heading text-lg leading-tight font-semibold">{reward}</p>
			{#if p.name.toLowerCase() !== reward.toLowerCase()}
				<p class="mt-0.5 text-sm wrap-break-word text-muted-foreground">{p.name}</p>
			{/if}
			{#if terms.length}<p class="mt-2 text-sm">{terms.join(' · ')}</p>{/if}
			{#if p.description}
				<p class="mt-1 text-xs wrap-break-word whitespace-pre-line text-muted-foreground">
					{p.description}
				</p>
			{/if}
		</div>
	</div>
	<div
		class="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-dashed px-4 py-2.5"
	>
		<p class="text-xs text-muted-foreground">
			{p.ends_at ? m.until(formatDate(p.ends_at, locale)) : m.noEnd}
			{#if p.used_percent !== null && p.used_percent >= 50}
				<span class="block font-medium text-promo">{m.usedPercent(p.used_percent)}</span>
			{/if}
		</p>
		{#if action}
			{@render action()}
		{:else if p.code}
			<span class="ml-auto flex min-w-0 items-center gap-2">
				<span class="font-mono text-sm font-semibold break-all">{p.code}</span>
				<CopyButton value={p.code} label={m.copy(p.code)} />
			</span>
		{:else}
			<span class="text-xs font-medium text-primary">{m.automatic}</span>
		{/if}
	</div>
</div>
