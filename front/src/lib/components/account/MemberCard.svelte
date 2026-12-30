<script lang="ts">
	import AwardIcon from '@lucide/svelte/icons/award';
	import type { LoyaltyStatus } from '@sa-ecommerce/api';
	import { currentLocale, store, t } from '#lib/i18n/page.js';
	import { medal, progress } from '#lib/loyalty.js';

	interface Props {
		loyalty: LoyaltyStatus;
		name: string;
	}
	let { loyalty, name }: Props = $props();

	const m = $derived(t().loyalty);
	const n = $derived(new Intl.NumberFormat(currentLocale() === 'en' ? 'en-GB' : 'id-ID'));
	const rank = $derived(loyalty.tiers.findIndex((x) => x.id === loyalty.tier?.id));
	const percent = $derived(progress(loyalty));
	const next = $derived(loyalty.next_tier);
</script>

<!-- Drawn like the card a shopper would carry. -->
<section
	class="relative isolate flex min-h-64 flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-linear-to-br from-primary-deep via-secondary-foreground to-primary-strong p-5 text-white shadow-lg shadow-primary-deep/20 sm:p-6"
	aria-labelledby="member-title"
>
	<svg
		viewBox="0 0 400 400"
		class="absolute -top-35 -right-35 -z-10 size-96 text-white/10"
		fill="none"
		stroke="currentColor"
		stroke-width="1.5"
		aria-hidden="true"
	>
		{#each [50, 85, 120, 155, 190] as r (r)}<circle cx="200" cy="200" {r} />{/each}
	</svg>

	<div class="flex items-start justify-between gap-4">
		<div class="min-w-0">
			<p class="truncate text-sm text-white/80">{store().name}</p>
			<h2 id="member-title" class="mt-1 truncate text-2xl font-semibold">
				<span class="sr-only">{m.title}:</span>
				{loyalty.tier?.name}
			</h2>
		</div>
		<span
			class="grid size-14 shrink-0 place-items-center rounded-full bg-linear-to-br text-primary-deep shadow-md ring-4 ring-white/15 {medal(
				rank
			)}"
			aria-hidden="true"
		>
			<AwardIcon class="size-7" />
		</span>
	</div>

	<div>
		<div class="flex items-end justify-between gap-4">
			<p class="shrink-0">
				<span class="block font-heading text-5xl leading-none font-semibold tabular-nums">
					{n.format(loyalty.points)}
				</span>
				<span class="mt-2 block text-sm text-white/80">{m.points(loyalty.year)}</span>
			</p>
			<p class="truncate text-sm font-semibold">{name}</p>
		</div>
		<div
			class="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20"
			role="progressbar"
			aria-label={m.progress}
			aria-valuenow={percent}
			aria-valuemin={0}
			aria-valuemax={100}
		>
			<div class="h-full rounded-full bg-linear-to-r {medal(rank)}" style:width="{percent}%"></div>
		</div>
		<p class="mt-2 text-sm">
			{next ? m.toNext(n.format(next.min_points - loyalty.points), next.name) : m.top}
		</p>
	</div>
</section>
