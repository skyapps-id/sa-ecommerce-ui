<script lang="ts">
	import AwardIcon from '@lucide/svelte/icons/award';
	import { formatRupiah, type LoyaltyStatus } from '@sa-ecommerce/api';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import { medal } from '#lib/loyalty.js';
	import { cn } from '#lib/utils.js';

	let { loyalty }: { loyalty: LoyaltyStatus } = $props();

	const m = $derived(t().loyalty);
	const intl = $derived(currentLocale() === 'en' ? 'en-GB' : 'id-ID');
	const n = $derived(new Intl.NumberFormat(intl));
	const resets = $derived(
		new Intl.DateTimeFormat(intl, { dateStyle: 'long', timeZone: 'UTC' }).format(
			new Date(`${loyalty.resets_on}T00:00:00Z`)
		)
	);
</script>

<!-- Every tier and what it takes; the shopper's own stands out. -->
<section
	class="flex flex-col rounded-2xl border bg-card p-5 shadow-xs"
	aria-labelledby="ladder-title"
>
	<h2 id="ladder-title" class="font-semibold">{m.ladder}</h2>
	<ol class="mt-3 flex-1 space-y-1">
		{#each loyalty.tiers as tier, i (tier.id)}
			{@render rung(tier.name, tier.min_points, i, tier.id === loyalty.tier?.id)}
		{/each}
	</ol>
	<p class="mt-3 border-t pt-3 text-xs text-muted-foreground">
		{m.rule(formatRupiah(loyalty.amount_per_point))}
		{m.resets(resets)}
	</p>
</section>

{#snippet rung(name: string, min: number, i: number, mine: boolean)}
	<li
		class={cn('flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm', mine && 'bg-accent')}
		aria-current={mine ? 'true' : undefined}
	>
		<span
			class={cn(
				'grid size-7 shrink-0 place-items-center rounded-full',
				loyalty.points >= min
					? `bg-linear-to-br text-primary-deep ${medal(i)}`
					: 'bg-muted text-muted-foreground'
			)}
			aria-hidden="true"
		>
			<AwardIcon class="size-4" />
		</span>
		<span class={cn('min-w-0 flex-1 truncate', mine && 'font-semibold text-primary')}>{name}</span>
		<span class={cn('tabular-nums', mine ? 'font-semibold text-primary' : 'text-muted-foreground')}>
			{m.from(n.format(min))}
		</span>
	</li>
{/snippet}
