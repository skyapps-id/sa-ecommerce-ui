<script lang="ts">
	import type { LedgerMonth } from '@sa-ecommerce/api';
	import { compactNumber, labelEvery, niceMax, ticks } from '#lib/dashboard.js';
	import { formatLedger, formatMonth } from '#lib/ledger.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	let { months }: { months: LedgerMonth[] } = $props();
	const mo = $derived(t().accounting.overview);
	const lang = $derived(locale.current);

	const HEIGHT = 240;
	const PAD = { top: 12, right: 4, bottom: 28, left: 56 };
	const GAP = 2;
	const TIP_W = 208;

	let width = $state(0);
	let active = $state<number | null>(null);

	const values = $derived(months.map((m) => [Number(m.income), Number(m.cost)]));
	const top = $derived(niceMax(Math.max(0, ...values.flat())));
	const plotW = $derived(Math.max(0, width - PAD.left - PAD.right));
	const plotH = HEIGHT - PAD.top - PAD.bottom;
	const slot = $derived(plotW / months.length);
	const barW = $derived(Math.max(2, Math.min(24, (slot - 12) / 2)));
	const every = $derived(labelEvery(months.length, plotW, 64));

	const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
	const cx = (i: number) => PAD.left + slot * i + slot / 2;

	/** Income left of the middle, costs right of it; round top, square foot. */
	function bar(i: number, side: 0 | 1): string {
		const h = (values[i][side] / top) * plotH;
		if (h <= 0) return '';
		const x = side ? cx(i) + GAP / 2 : cx(i) - GAP / 2 - barW;
		const base = PAD.top + plotH;
		const r = Math.min(4, barW / 2, h);
		return `M${x},${base}V${base - h + r}Q${x},${base - h} ${x + r},${base - h}H${x + barW - r}Q${x + barW},${base - h} ${x + barW},${base - h + r}V${base}Z`;
	}

	const tip = $derived(active === null ? null : months[active]);
	const tipLeft = $derived.by(() => {
		if (active === null) return 0;
		const right = cx(active) + barW + 10;
		return right + TIP_W <= width ? right : Math.max(0, cx(active) - barW - 10 - TIP_W);
	});

	function onkeydown(e: KeyboardEvent) {
		const last = months.length - 1;
		const to: Record<string, number | null> = {
			ArrowLeft: Math.max(0, (active ?? last + 1) - 1),
			ArrowRight: Math.min(last, (active ?? -1) + 1),
			Home: 0,
			End: last,
			Escape: null
		};
		if (!(e.key in to)) return;
		e.preventDefault();
		active = to[e.key];
	}
</script>

<ul class="mb-3 flex gap-5 text-sm">
	<li class="flex items-center gap-2">
		<span class="size-2.5 rounded-xs bg-chart-1" aria-hidden="true"></span>{mo.income}
	</li>
	<li class="flex items-center gap-2">
		<span class="size-2.5 rounded-xs bg-chart-3" aria-hidden="true"></span>{mo.cost}
	</li>
</ul>
<div class="relative" bind:clientWidth={width}>
	{#if width > 0}
		<!-- Arrow keys step through the months; the table view carries the same figures. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<svg
			{width}
			height={HEIGHT}
			viewBox="0 0 {width} {HEIGHT}"
			role="img"
			aria-label={mo.trendLabel(months.length)}
			tabindex="0"
			class="block rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			{onkeydown}
			onblur={() => (active = null)}
			onpointerleave={() => (active = null)}
		>
			{#each ticks(top) as v (v)}
				<line
					x1={PAD.left}
					x2={width - PAD.right}
					y1={y(v)}
					y2={y(v)}
					class={v === 0 ? 'stroke-border' : 'stroke-border/60'}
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
			{#each months as m, i (m.month)}
				<g class="transition-opacity" opacity={active === null || active === i ? 1 : 0.45}>
					<path d={bar(i, 0)} class="fill-chart-1" />
					<path d={bar(i, 1)} class="fill-chart-3" />
				</g>
				{#if (months.length - 1 - i) % every === 0}
					<text
						x={cx(i)}
						y={HEIGHT - 8}
						text-anchor="middle"
						class="fill-muted-foreground text-[11px]"
					>
						{formatMonth(m.month, lang, 'short')}
					</text>
				{/if}
				<!-- The whole slot reacts, not only the bars. -->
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
		</svg>
		{#if tip}
			<div
				class="pointer-events-none absolute top-2 z-10 w-52 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
				style:left="{tipLeft}px"
				role="status"
				aria-live="polite"
			>
				<p class="font-medium">{formatMonth(tip.month, lang)}</p>
				<dl class="mt-1.5 space-y-1 tabular-nums">
					{#each [[mo.income, tip.income], [mo.cost, tip.cost]] as [label, amount] (label)}
						<div class="flex justify-between gap-3">
							<dt class="text-muted-foreground">{label}</dt>
							<dd>{formatLedger(amount)}</dd>
						</div>
					{/each}
					<div class="flex justify-between gap-3 border-t pt-1 font-semibold">
						<dt>{mo.result}</dt>
						<dd>{formatLedger(tip.profit)}</dd>
					</div>
				</dl>
			</div>
		{/if}
	{:else}
		<div style:height="{HEIGHT}px"></div>
	{/if}
</div>
