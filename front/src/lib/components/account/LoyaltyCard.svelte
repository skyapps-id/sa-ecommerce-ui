<script lang="ts">
	import CrownIcon from '@lucide/svelte/icons/crown';
	import { formatRupiah, type LoyaltyStatus } from '@sa-ecommerce/api';
	import { page } from '$app/state';
	import { localeFromParam } from '#lib/i18n/index.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		loyalty: LoyaltyStatus;
	}
	let { loyalty }: Props = $props();

	const m = $derived(t().loyalty);
	const intl = $derived(localeFromParam(page.params.lang) === 'en' ? 'en-GB' : 'id-ID');
	const n = $derived(new Intl.NumberFormat(intl));
	const next = $derived(loyalty.next_tier);
	const from = $derived(loyalty.tier?.min_points ?? 0);
	const percent = $derived(
		next ? Math.round(((loyalty.points - from) / (next.min_points - from)) * 100) : 100
	);
	const resets = $derived(
		new Intl.DateTimeFormat(intl, { dateStyle: 'long', timeZone: 'UTC' }).format(
			new Date(`${loyalty.resets_on}T00:00:00Z`)
		)
	);
</script>

<section class="rounded-xl border bg-card p-5 shadow-xs sm:p-6" aria-labelledby="loyalty-title">
	<div class="flex items-center gap-4">
		<span class="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
			<CrownIcon class="size-6" aria-hidden="true" />
		</span>
		<div class="min-w-0 flex-1">
			<h2 id="loyalty-title" class="text-sm text-muted-foreground">{m.title}</h2>
			<p class="truncate font-heading text-xl font-semibold">{loyalty.tier?.name}</p>
		</div>
		<p class="text-right">
			<span class="block font-heading text-2xl font-semibold tabular-nums">
				{n.format(loyalty.points)}
			</span>
			<span class="text-sm text-muted-foreground">{m.points(loyalty.year)}</span>
		</p>
	</div>
	<div
		class="mt-4 h-2 overflow-hidden rounded-full bg-muted"
		role="progressbar"
		aria-label={m.progress}
		aria-valuenow={percent}
		aria-valuemin={0}
		aria-valuemax={100}
	>
		<div class="h-full rounded-full bg-primary" style:width="{percent}%"></div>
	</div>
	<p class="mt-2 text-sm font-medium">
		{next ? m.toNext(n.format(next.min_points - loyalty.points), next.name) : m.top}
	</p>
	<p class="mt-1 text-sm text-muted-foreground">
		{m.rule(formatRupiah(loyalty.amount_per_point))}
		{m.resets(resets)}
	</p>
</section>
