<script lang="ts">
	import { parseDate, type DateValue } from '@internationalized/date';
	import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { Popover, RangeCalendar } from 'bits-ui';
	import { buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { periodRange, type Period } from '#lib/finance.js';
	import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { formatDateRange, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	type Range = { from: string; to: string };
	interface Props {
		/** First and last date; "" leaves that side open. */
		from: string;
		to: string;
		/** Whether "all dates" is a choice. */
		all?: boolean;
		/** More choices than the usual periods. */
		extra?: (Range & { label: string })[];
		id?: string;
		/** Names the filter when no label points at it. */
		label?: string;
		/** The side of the filter the calendar lines up with. */
		align?: 'start' | 'end';
		onchange?: () => void;
		class?: string;
	}

	let {
		from = $bindable(),
		to = $bindable(),
		all = true,
		extra = [],
		id,
		label,
		align = 'end',
		onchange,
		class: className
	}: Props = $props();
	const m = $derived(t());
	const md = $derived(m.dateRange);

	const PERIODS: Period[] = ['all', 'today', 'week', 'month', 'lastMonth', 'year'];
	let open = $state(false);
	/** The label clicked last: on the 1st, today and this month are the same dates. */
	let clicked = $state('');
	// Read again on opening: the page may stay open past midnight.
	let today = $state(todayJakarta());

	const choices = $derived([
		...PERIODS.filter((k) => all || k !== 'all').map((k) => ({
			label: m.finance.tx.periods[k],
			...periodRange(k, today)
		})),
		...extra
	]);
	const matching = $derived(choices.filter((c) => c.from === from && c.to === to));
	const chosen = $derived(matching.find((c) => c.label === clicked) ?? matching[0]);
	const dates = $derived(formatDateRange(from, to, locale.current, today));

	let draft = $state<{ start?: DateValue; end?: DateValue }>({});
	let month = $state<DateValue>(parseDate(todayJakarta()));

	function toggle(on: boolean) {
		open = on;
		if (!on) return;
		today = todayJakarta();
		draft = from && to ? { start: parseDate(from), end: parseDate(to) } : {};
		month = parseDate(to || from || today);
	}

	function apply(next: Range, name = '') {
		open = false;
		clicked = name;
		if (next.from === from && next.to === to) return;
		from = next.from;
		to = next.to;
		onchange?.();
	}

	function drawn(v: { start?: DateValue; end?: DateValue }) {
		draft = v;
		if (v.start && v.end) apply({ from: v.start.toString(), to: v.end.toString() });
	}

	const nav = cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'max-sm:size-10');
	const jump =
		'h-8 cursor-pointer rounded-md bg-transparent px-1.5 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:h-10';
</script>

<Popover.Root bind:open={() => open, toggle}>
	<Popover.Trigger
		{id}
		aria-label={label && `${label}: ${chosen?.label ?? dates}`}
		class={cn(nativeSelect, '@container block w-full min-w-0 pr-2.5 text-left', className)}
	>
		<span class="flex items-center gap-2">
			<span class="truncate">{chosen?.label ?? dates}</span>
			{#if chosen && dates}
				<span class="hidden truncate text-muted-foreground @3xs:inline">{dates}</span>
			{/if}
			<CalendarDaysIcon class="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
		</span>
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			{align}
			sideOffset={4}
			collisionPadding={8}
			class="z-50 flex max-h-(--bits-popover-content-available-height) max-w-[calc(100vw-1rem)] overflow-y-auto rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none max-sm:w-80 max-sm:flex-col"
		>
			<ul
				class="flex shrink-0 gap-1 p-2 max-sm:flex-wrap max-sm:border-b sm:w-40 sm:flex-col sm:border-r"
				aria-label={m.finance.tx.period}
			>
				{#each choices as c (c.label)}
					<li>
						<button
							type="button"
							aria-pressed={c === chosen}
							onclick={() => apply(c, c.label)}
							class={cn(
								'w-full cursor-pointer rounded-sm px-2.5 py-1.5 text-left text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:border max-sm:py-2',
								c === chosen ? 'bg-accent font-medium text-accent-foreground' : 'hover:bg-accent/60'
							)}
						>
							{c.label}
						</button>
					</li>
				{/each}
			</ul>
			<RangeCalendar.Root
				bind:value={() => draft as { start: DateValue; end: DateValue }, drawn}
				bind:placeholder={month}
				maxValue={parseDate(today)}
				locale={INTL_LOCALE[locale.current]}
				weekStartsOn={1}
				weekdayFormat="short"
				preventDeselect
				calendarLabel={m.finance.tx.period}
				class="p-3"
			>
				{#snippet children({ months, weekdays })}
					<RangeCalendar.Header class="flex items-center justify-between gap-1">
						<RangeCalendar.PrevButton class={nav} aria-label={md.prevMonth}>
							<ChevronLeftIcon aria-hidden="true" />
						</RangeCalendar.PrevButton>
						<div class="flex">
							<RangeCalendar.MonthSelect class={jump} aria-label={md.month} />
							<RangeCalendar.YearSelect class={jump} aria-label={md.year} />
						</div>
						<RangeCalendar.NextButton class={nav} aria-label={md.nextMonth}>
							<ChevronRightIcon aria-hidden="true" />
						</RangeCalendar.NextButton>
					</RangeCalendar.Header>
					{#each months as view (view.value.toString())}
						<RangeCalendar.Grid class="mt-2 w-full border-collapse select-none">
							<RangeCalendar.GridHead>
								<RangeCalendar.GridRow class="flex">
									{#each weekdays as day, i (i)}
										<RangeCalendar.HeadCell
											class="flex-1 pb-1 text-center text-xs font-normal text-muted-foreground"
										>
											{day}
										</RangeCalendar.HeadCell>
									{/each}
								</RangeCalendar.GridRow>
							</RangeCalendar.GridHead>
							<RangeCalendar.GridBody>
								{#each view.weeks as week, w (w)}
									<RangeCalendar.GridRow class="flex">
										{#each week as date (date.toString())}
											<RangeCalendar.Cell
												{date}
												month={view.value}
												class="flex-1 py-0.5 text-center"
											>
												<RangeCalendar.Day
													class="grid h-9 w-full min-w-9 cursor-pointer place-items-center rounded-md text-sm tabular-nums outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-highlighted:rounded-none data-highlighted:bg-accent data-outside-month:invisible data-range-middle:rounded-none data-range-middle:bg-accent data-selection-end:bg-primary data-selection-end:text-primary-foreground data-selection-start:bg-primary data-selection-start:text-primary-foreground data-today:font-bold data-today:underline data-today:underline-offset-4 data-disabled:pointer-events-none data-disabled:text-muted-foreground/50"
												/>
											</RangeCalendar.Cell>
										{/each}
									</RangeCalendar.GridRow>
								{/each}
							</RangeCalendar.GridBody>
						</RangeCalendar.Grid>
					{/each}
					<p class="mt-2 text-center text-xs text-muted-foreground" aria-live="polite">
						{draft.start && !draft.end ? md.pickEnd : md.pickStart}
					</p>
				{/snippet}
			</RangeCalendar.Root>
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
