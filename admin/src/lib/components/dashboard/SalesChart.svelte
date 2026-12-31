<script lang="ts">
	import { formatRupiah, toRupiah, type SalesDay } from '@sa-ecommerce/api';
	import { compactNumber, labelEvery, niceMax, ticks } from '#lib/dashboard.js';
	import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		daily: SalesDay[];
	}

	let { daily }: Props = $props();

	const md = $derived(t().dashboard);
	const lang = $derived(locale.current);

	const HEIGHT = 240;
	const PAD = { top: 12, right: 4, bottom: 28, left: 52 };
	const MAX_BAR = 24;
	const GAP = 2;

	let width = $state(0);
	let active = $state<number | null>(null);

	const values = $derived(daily.map((d) => Number(toRupiah(d.revenue))));
	const top = $derived(niceMax(Math.max(0, ...values)));
	const yTicks = $derived(ticks(top));
	const empty = $derived(values.every((v) => v === 0));

	const plotW = $derived(Math.max(0, width - PAD.left - PAD.right));
	const plotH = HEIGHT - PAD.top - PAD.bottom;
	const slot = $derived(daily.length ? plotW / daily.length : 0);
	const barW = $derived(Math.max(1, Math.min(MAX_BAR, slot - GAP)));
	const every = $derived(labelEvery(daily.length, plotW));

	const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
	const cx = (i: number) => PAD.left + slot * i + slot / 2;

	/** A column with a 4px rounded top and a square foot on the baseline. */
	function bar(i: number): string {
		const h = (values[i] / top) * plotH;
		if (h <= 0) return '';
		const x = cx(i) - barW / 2;
		const base = PAD.top + plotH;
		const r = Math.min(4, barW / 2, h);
		return `M${x},${base}V${base - h + r}Q${x},${base - h} ${x + r},${base - h}H${x + barW - r}Q${x + barW},${base - h} ${x + barW},${base - h + r}V${base}Z`;
	}

	const dayFormats = $derived({
		short: new Intl.DateTimeFormat(INTL_LOCALE[lang], {
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC'
		}),
		week: new Intl.DateTimeFormat(INTL_LOCALE[lang], {
			weekday: 'short',
			day: 'numeric',
			timeZone: 'UTC'
		}),
		long: new Intl.DateTimeFormat(INTL_LOCALE[lang], {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC'
		})
	});
	const asDate = (d: string) => new Date(`${d}T00:00:00Z`);
	const axisLabel = (d: string) =>
		(daily.length <= 7 ? dayFormats.week : dayFormats.short).format(asDate(d));

	// Labels run back from today so the latest day is always named.
	const labelled = $derived(
		new Set(daily.map((_, i) => i).filter((i) => (daily.length - 1 - i) % every === 0))
	);

	const tip = $derived(active === null ? null : daily[active]);
	// Beside the column, never over it: right when it fits, else left.
	const TIP_W = 176;
	const tipLeft = $derived(
		active === null
			? 0
			: cx(active) + barW / 2 + 8 + TIP_W <= width
				? cx(active) + barW / 2 + 8
				: Math.max(0, cx(active) - barW / 2 - 8 - TIP_W)
	);

	function onkeydown(e: KeyboardEvent) {
		const last = daily.length - 1;
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			const step = e.key === 'ArrowLeft' ? -1 : 1;
			active = Math.min(last, Math.max(0, (active ?? (step < 0 ? last + 1 : -1)) + step));
		} else if (e.key === 'Home') {
			e.preventDefault();
			active = 0;
		} else if (e.key === 'End') {
			e.preventDefault();
			active = last;
		} else if (e.key === 'Escape') {
			active = null;
		}
	}
</script>

<div class="relative" bind:clientWidth={width}>
	{#if width > 0}
		<!-- Arrow keys step through the days; the table view carries the same figures. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<svg
			{width}
			height={HEIGHT}
			viewBox="0 0 {width} {HEIGHT}"
			role="img"
			aria-label={md.chartLabel(daily.length)}
			tabindex="0"
			class="block rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			{onkeydown}
			onblur={() => (active = null)}
			onpointerleave={() => (active = null)}
		>
			<!-- Grid and value axis -->
			{#each yTicks as v (v)}
				<line
					x1={PAD.left}
					x2={width - PAD.right}
					y1={y(v)}
					y2={y(v)}
					class={v === 0 ? 'stroke-border' : 'stroke-border/60'}
					stroke-width="1"
				/>
				<text
					x={PAD.left - 8}
					y={y(v)}
					dy="0.32em"
					text-anchor="end"
					class="fill-muted-foreground text-[11px] tabular-nums"
				>
					{v === 0 ? '0' : compactNumber(v, lang)}
				</text>
			{/each}

			<!-- Columns -->
			{#each daily as d, i (d.date)}
				{#if values[i] > 0}
					<path
						d={bar(i)}
						class="fill-chart-1 transition-opacity"
						opacity={active === null || active === i ? 1 : 0.45}
					/>
				{/if}
				{#if labelled.has(i)}
					<text
						x={cx(i)}
						y={HEIGHT - 8}
						text-anchor={i === daily.length - 1 && daily.length > 7 ? 'end' : 'middle'}
						dx={i === daily.length - 1 && daily.length > 7 ? slot / 2 : 0}
						class="fill-muted-foreground text-[11px]"
					>
						{axisLabel(d.date)}
					</text>
				{/if}
			{/each}

			<!-- Hit areas: the whole column slot, bigger than the bar. -->
			{#each daily as d, i (d.date)}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<rect
					x={PAD.left + slot * i}
					y={PAD.top}
					width={slot}
					height={plotH}
					fill="transparent"
					onpointerenter={() => (active = i)}
					onpointerdown={() => (active = i)}
				/>
			{/each}

			{#if active !== null}
				<line
					x1={cx(active)}
					x2={cx(active)}
					y1={PAD.top}
					y2={PAD.top + plotH}
					class="pointer-events-none stroke-muted-foreground/30"
					stroke-width="1"
				/>
			{/if}
		</svg>

		{#if empty}
			<p
				class="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 pl-12 text-center text-sm text-muted-foreground"
			>
				{md.noSales}
			</p>
		{/if}

		{#if tip}
			<div
				class="pointer-events-none absolute top-2 z-10 w-44 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
				style:left="{tipLeft}px"
				role="status"
				aria-live="polite"
			>
				<p class="font-medium">
					{dayFormats.long.format(asDate(tip.date))}
					{#if active === daily.length - 1}
						<span class="text-muted-foreground">· {md.todayMark}</span>
					{/if}
				</p>
				<p class="mt-1 text-sm font-semibold">{formatRupiah(tip.revenue)}</p>
				<p class="text-muted-foreground">{md.ordersItems(tip.orders, tip.items)}</p>
			</div>
		{/if}
	{:else}
		<div style:height="{HEIGHT}px"></div>
	{/if}
</div>
