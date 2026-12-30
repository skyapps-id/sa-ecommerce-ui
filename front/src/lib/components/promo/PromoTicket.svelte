<script lang="ts">
	import type { Snippet } from 'svelte';
	import { promotionHeadline, promotionTerms, type PublicPromotion } from '@sa-ecommerce/api';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import CopyButton from '#lib/components/order/CopyButton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDate } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import { daysLeft } from '#lib/promotions.js';
	import PromoIcon from './PromoIcon.svelte';

	interface Props {
		promotion: PublicPromotion;
		/** In place of the code and its copy button. */
		action?: Snippet;
		/** Offer a way to the products when there is no code to copy. */
		shop?: boolean;
		/** Grey: it cannot be used now. */
		disabled?: boolean;
	}

	let { promotion: p, action, shop = false, disabled = false }: Props = $props();
	const m = $derived(t().vouchers);
	const locale = $derived(currentLocale());
	const headline = $derived(promotionHeadline(p, locale));
	const terms = $derived(promotionTerms(p, locale));
	const days = $derived(p.ends_at ? daysLeft(p.ends_at) : null);
	const ends = $derived(
		!p.ends_at
			? ''
			: days === 0
				? m.endsToday
				: days === 1
					? m.endsTomorrow
					: m.until(formatDate(p.ends_at, locale))
	);
	const soon = $derived(!disabled && days !== null && days <= 1);
</script>

<!-- A low ticket: the reward in the shop's colour, torn off from its conditions. -->
<div class={['ticket @container min-w-0', disabled && 'off text-muted-foreground']}>
	<div class="grid h-full grid-cols-[2fr_3fr] @sm:grid-cols-[3fr_5fr]">
		<div
			class="value relative isolate flex min-w-0 flex-col justify-center overflow-hidden px-3 py-2.5 text-ticket-foreground @sm:px-4"
		>
			<PromoIcon
				reward={p.reward}
				class="absolute -right-3 -bottom-5 -z-10 size-20 -rotate-12 opacity-15"
			/>
			{#if headline.lead}<p class="text-xs font-semibold">{headline.lead}</p>{/if}
			<p
				class="font-heading text-lg leading-tight font-bold tracking-tight @sm:text-xl @xl:text-2xl"
			>
				{headline.value}
			</p>
		</div>

		<div class="stub relative isolate flex min-w-0 flex-col gap-1 px-3.5 py-2.5 @sm:px-4">
			<p class="text-sm leading-snug font-semibold wrap-break-word">{p.name}</p>
			{#if terms.length}
				<p class="text-xs text-muted-foreground">{terms.join(' · ')}</p>
			{/if}
			{#if p.description}
				<p class="text-xs wrap-break-word whitespace-pre-line text-muted-foreground">
					{p.description}
				</p>
			{/if}
			<div class="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
				{#if ends}
					<p
						class={[
							'flex items-center gap-1 text-xs',
							soon ? 'font-semibold text-promo' : 'text-muted-foreground'
						]}
					>
						<ClockIcon class="size-3.5 shrink-0" aria-hidden="true" />{ends}
					</p>
				{/if}
				{#if p.used_percent !== null && p.used_percent >= 50}
					<p class={['text-xs font-semibold', !disabled && 'text-promo']}>
						{m.usedPercent(p.used_percent)}
					</p>
				{/if}
				{#if action}
					{@render action()}
				{:else if p.code}
					<span class="flex w-full min-w-0 items-center gap-2 @xl:w-auto">
						<span
							class="flex min-h-8 flex-1 items-center justify-center rounded-md border border-dashed border-input bg-muted px-3 font-mono text-sm font-semibold break-all"
						>
							{p.code}
						</span>
						<CopyButton value={p.code} label={m.copy(p.code)} />
					</span>
				{:else if shop}
					<Button href={href('/search')} variant="link" size="sm" class="ml-auto h-6 gap-0.5 px-0">
						{t().cart.startShopping}<ChevronRightIcon aria-hidden="true" />
					</Button>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	/* The outline follows the notches, which a border cannot. */
	.ticket {
		--r: 0.8rem;
		--notch: 0.5rem;
		filter: drop-shadow(0 0 0.5px rgb(15 23 42 / 0.45)) drop-shadow(0 2px 5px rgb(15 23 42 / 0.1));
	}
	.off {
		--ticket: var(--border);
		--ticket-foreground: var(--muted-foreground);
	}
	/* The colour is cut, not the content: a "copied" note may stick out. */
	.value::before,
	.stub::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -20;
		mask:
			radial-gradient(circle var(--notch) at var(--side) 0, #0000 97%, #000) 0 0 / 100% 51%
				no-repeat,
			radial-gradient(circle var(--notch) at var(--side) 100%, #0000 97%, #000) 0 100% / 100% 51%
				no-repeat;
	}
	.value {
		--side: 100%;
		border-radius: var(--r) 0 0 var(--r);
	}
	.value::before {
		background: var(--ticket);
	}
	.stub {
		--side: 0;
	}
	.stub::before {
		background: var(--card);
		border-radius: 0 var(--r) var(--r) 0;
	}
	/* The tear line. */
	.stub::after {
		content: '';
		position: absolute;
		inset: 0.75rem auto 0.75rem -1px;
		border-left: 2px dashed var(--card);
	}
</style>
