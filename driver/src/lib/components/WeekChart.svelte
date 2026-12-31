<script lang="ts">
	import type { DriverDay } from '@sa-ecommerce/api';
	import { arrivedRate } from '@sa-ecommerce/ui/delivery.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	let { days }: { days: DriverDay[] } = $props();
	const mv = $derived(t().delivery.drive.stats);

	let picked = $state<string | null>(null);
	const today = $derived(days.at(-1)?.date);
	const day = $derived(days.find((d) => d.date === picked) ?? days.at(-1));
	const top = $derived(Math.max(1, ...days.map((d) => d.delivered + d.failed)));
	const arrived = $derived(days.reduce((n, d) => n + d.delivered, 0));
	const rate = $derived(arrivedRate(days));

	const show = (date: string, options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', {
			...options,
			timeZone: 'UTC'
		}).format(new Date(`${date}T00:00:00Z`));
	const long = (date: string) =>
		date === today ? mv.today : show(date, { weekday: 'long', day: 'numeric', month: 'short' });
</script>

<section class="rounded-2xl border bg-card p-4 shadow-sm" aria-labelledby="week-title">
	<div class="flex items-start justify-between gap-3">
		<div>
			<h2 id="week-title" class="text-base font-semibold">{mv.week}</h2>
			<p class="text-note text-muted-foreground">
				{rate === null ? mv.weekNone : mv.weekTotal(arrived)}
			</p>
		</div>
		{#if rate !== null}
			<p class="text-right">
				<span class="block text-title font-bold tracking-tight tabular-nums">{rate}%</span>
				<span class="text-note text-muted-foreground">{mv.rate}</span>
			</p>
		{/if}
	</div>

	{#if rate !== null}
		<div class="mt-4 grid grid-cols-7 border-b" role="group" aria-labelledby="week-title">
			{#each days as d (d.date)}
				<button
					type="button"
					class="group flex h-36 flex-col items-center justify-end gap-0.5 rounded-t-md outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
					aria-pressed={d.date === day?.date}
					aria-label="{long(d.date)}: {mv.dayText(d.delivered, d.failed)}"
					onclick={() => (picked = d.date)}
				>
					{#if d.failed}
						<span
							class="w-7 shrink-0 rounded-t-md bg-destructive"
							style:height="{(d.failed / top) * 80}%"
						></span>
					{/if}
					{#if d.delivered}
						<span
							class={cn('w-7 shrink-0 bg-success', !d.failed && 'rounded-t-md')}
							style:height="{(d.delivered / top) * 80}%"
						></span>
					{/if}
				</button>
			{/each}
		</div>
		<div class="mt-1.5 grid grid-cols-7 text-center text-note" aria-hidden="true">
			{#each days as d (d.date)}
				<span
					class={d.date === day?.date ? 'font-semibold text-foreground' : 'text-muted-foreground'}
				>
					{show(d.date, { weekday: 'short' })}
				</span>
			{/each}
		</div>

		{#if day}
			<p
				class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-note"
				aria-live="polite"
			>
				<span class="font-medium">{long(day.date)}</span>
				<span class="flex gap-4 text-muted-foreground tabular-nums">
					<span class="flex items-center gap-1.5">
						<span class="size-2.5 rounded-sm bg-success" aria-hidden="true"></span>
						{mv.arrivedN(day.delivered)}
					</span>
					<span class="flex items-center gap-1.5">
						<span class="size-2.5 rounded-sm bg-destructive" aria-hidden="true"></span>
						{mv.failedN(day.failed)}
					</span>
				</span>
			</p>
		{/if}
	{/if}
</section>
