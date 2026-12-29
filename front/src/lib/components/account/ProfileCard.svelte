<script lang="ts">
	import CrownIcon from '@lucide/svelte/icons/crown';
	import { formatRupiah, type Customer, type LoyaltyStatus } from '@sa-ecommerce/api';
	import { page } from '$app/state';
	import { localeFromParam } from '#lib/i18n/index.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		account: Customer;
		/** Absent when points are switched off or cannot be read. */
		loyalty?: LoyaltyStatus | null;
	}
	let { account, loyalty }: Props = $props();

	const m = $derived(t().loyalty);
	const intl = $derived(localeFromParam(page.params.lang) === 'en' ? 'en-GB' : 'id-ID');
	const n = $derived(new Intl.NumberFormat(intl));
	const initial = $derived(account.name.trim().charAt(0).toUpperCase() || '?');
	const since = $derived(
		new Intl.DateTimeFormat(intl, {
			month: 'long',
			year: 'numeric',
			timeZone: 'Asia/Jakarta'
		}).format(new Date(account.created_at))
	);

	const next = $derived(loyalty?.next_tier);
	const from = $derived(loyalty?.tier?.min_points ?? 0);
	const percent = $derived(
		loyalty && next ? Math.round(((loyalty.points - from) / (next.min_points - from)) * 100) : 100
	);
	const resets = $derived(
		loyalty
			? new Intl.DateTimeFormat(intl, { dateStyle: 'long', timeZone: 'UTC' }).format(
					new Date(`${loyalty.resets_on}T00:00:00Z`)
				)
			: ''
	);
</script>

<!-- Who the shopper is and, below the line, where they stand this year. -->
<section class="overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-xs">
	<div class="flex items-center gap-4 p-5 sm:p-6">
		{#if account.avatar_url}
			<img
				src={account.avatar_url}
				alt=""
				class="size-16 shrink-0 rounded-full object-cover ring-2 ring-white/40"
				referrerpolicy="no-referrer"
			/>
		{:else}
			<span
				class="grid size-16 shrink-0 place-items-center rounded-full bg-white font-heading text-2xl font-semibold text-primary"
				aria-hidden="true"
			>
				{initial}
			</span>
		{/if}
		<div class="min-w-0">
			<h1 class="truncate text-xl font-semibold sm:text-2xl">{account.name}</h1>
			<p class="mt-0.5 text-sm text-white/85">{t().account.memberSince(since)}</p>
		</div>
	</div>

	{#if loyalty}
		<div class="border-t border-white/20 bg-black/10 p-5 sm:px-6">
			<h2 class="sr-only">{m.title}</h2>
			<div class="flex items-center justify-between gap-4">
				<p class="flex min-w-0 items-center gap-2 font-heading text-lg font-semibold">
					<CrownIcon class="size-5 shrink-0" aria-hidden="true" />
					<span class="truncate">{loyalty.tier?.name}</span>
				</p>
				<p class="shrink-0 text-sm text-white/85">
					<span class="font-heading text-lg font-semibold text-white tabular-nums">
						{n.format(loyalty.points)}
					</span>
					{m.points(loyalty.year)}
				</p>
			</div>
			<div
				class="mt-3 h-2 overflow-hidden rounded-full bg-white/25"
				role="progressbar"
				aria-label={m.progress}
				aria-valuenow={percent}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div class="h-full rounded-full bg-white" style:width="{percent}%"></div>
			</div>
			<p class="mt-3 text-sm font-medium">
				{next ? m.toNext(n.format(next.min_points - loyalty.points), next.name) : m.top}
			</p>
			<p class="mt-1 text-sm text-white/85">
				{m.rule(formatRupiah(loyalty.amount_per_point))}
				{m.resets(resets)}
			</p>
		</div>
	{/if}
</section>
