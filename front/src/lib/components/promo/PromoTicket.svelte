<script lang="ts">
	import type { Snippet } from 'svelte';
	import { promotionHeadline, promotionTerms, type PublicPromotion } from '@sa-ecommerce/api';
	import CheckIcon from '@lucide/svelte/icons/check';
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
	}

	let { promotion: p, action, shop = false }: Props = $props();
	const m = $derived(t().vouchers);
	const locale = $derived(currentLocale());
	const headline = $derived(promotionHeadline(p, locale));
	const terms = $derived(promotionTerms(p, locale));
	const days = $derived(p.ends_at ? daysLeft(p.ends_at) : null);
	const ends = $derived(
		!p.ends_at
			? m.noEnd
			: days === 0
				? m.endsToday
				: days === 1
					? m.endsTomorrow
					: m.until(formatDate(p.ends_at, locale))
	);
	const soon = $derived(days !== null && days <= 1);
</script>

<!-- A ticket: the reward in the shop's colour, torn off from its conditions.
     Side by side when there is room, stacked when narrow. -->
<div class="ticket @container min-w-0">
	<div class="grid h-full grid-rows-[auto_1fr] @xl:grid-cols-[2fr_3fr] @xl:grid-rows-1">
		<div
			class="value relative isolate flex min-h-29 flex-col justify-center overflow-hidden px-5 py-4 text-ticket-foreground @xl:px-7 @xl:py-7"
		>
			<PromoIcon
				reward={p.reward}
				class="absolute -right-4 -bottom-6 -z-10 size-28 -rotate-12 opacity-15 @xl:-right-3 @xl:-bottom-8 @xl:size-40"
			/>
			{#if headline.lead}<p class="text-sm font-semibold">{headline.lead}</p>{/if}
			<p class="font-heading text-3xl leading-tight font-bold tracking-tight @xl:text-4xl">
				{headline.value}
			</p>
			<p class="mt-1 text-sm font-medium wrap-break-word">{p.name}</p>
		</div>

		<div class="stub relative isolate flex min-w-0 flex-col gap-3 px-5 py-4 @xl:px-7 @xl:py-5">
			{#if terms.length || p.description}
				<div class="flex flex-1 flex-col gap-2 @xl:justify-center">
					{#if terms.length}
						<ul class="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
							{#each terms as term (term)}
								<li class="flex items-start gap-1.5">
									<CheckIcon class="mt-1 size-3.5 shrink-0 text-primary" aria-hidden="true" />{term}
								</li>
							{/each}
						</ul>
					{/if}
					{#if p.description}
						<p class="text-sm wrap-break-word whitespace-pre-line text-muted-foreground">
							{p.description}
						</p>
					{/if}
				</div>
			{/if}
			{#if p.used_percent !== null && p.used_percent >= 50}
				<div>
					<div class="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
						<div class="h-full rounded-full bg-promo" style:width="{p.used_percent}%"></div>
					</div>
					<p class="mt-1 text-xs font-medium text-promo">{m.usedPercent(p.used_percent)}</p>
				</div>
			{/if}
			<div class="mt-auto flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-2">
				<p
					class={[
						'flex items-center gap-1.5 text-sm',
						soon ? 'font-semibold text-promo' : 'text-muted-foreground'
					]}
				>
					<ClockIcon class="size-4 shrink-0" aria-hidden="true" />{ends}
				</p>
				{#if action}
					{@render action()}
				{:else if p.code}
					<span class="flex w-full min-w-0 items-center gap-2 @xl:w-auto">
						<span
							class="flex min-h-9 flex-1 items-center justify-center rounded-md border border-dashed border-input bg-muted px-3 font-mono text-sm font-semibold break-all"
						>
							{p.code}
						</span>
						<CopyButton value={p.code} label={m.copy(p.code)} />
					</span>
				{:else if shop}
					<Button href={href('/search')} class="ml-auto">{t().cart.startShopping}</Button>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	/* The outline follows the notches, which a border cannot. */
	.ticket {
		--r: 0.9rem;
		--notch: 0.6rem;
		filter: drop-shadow(0 0 0.5px rgb(15 23 42 / 0.45)) drop-shadow(0 2px 5px rgb(15 23 42 / 0.1));
	}
	/* The colour is cut, not the content: a "copied" note may stick out. */
	.value::before,
	.stub::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -20;
		mask:
			radial-gradient(circle var(--notch) at var(--a), #0000 97%, #000) var(--a) / var(--half)
				no-repeat,
			radial-gradient(circle var(--notch) at var(--b), #0000 97%, #000) var(--b) / var(--half)
				no-repeat;
	}
	.value {
		--a: 0 100%;
		--b: 100% 100%;
		--half: 51% 100%;
		border-radius: var(--r) var(--r) 0 0;
	}
	.stub {
		--a: 0 0;
		--b: 100% 0;
		--half: 51% 100%;
	}
	.value::before {
		background: var(--ticket);
	}
	.stub::before {
		background: var(--card);
		border-radius: 0 0 var(--r) var(--r);
	}
	/* The tear line. */
	.stub::after {
		content: '';
		position: absolute;
		top: -1px;
		right: 1rem;
		left: 1rem;
		border-top: 2px dashed var(--card);
	}
	@container (width >= 36rem) {
		.value {
			--a: 100% 0;
			--b: 100% 100%;
			--half: 100% 51%;
			border-radius: var(--r) 0 0 var(--r);
		}
		.stub {
			--a: 0 0;
			--b: 0 100%;
			--half: 100% 51%;
		}
		.stub::before {
			border-radius: 0 var(--r) var(--r) 0;
		}
		.stub::after {
			inset: 1rem auto 1rem -1px;
			border-top: 0;
			border-left: 2px dashed var(--card);
		}
	}
</style>
