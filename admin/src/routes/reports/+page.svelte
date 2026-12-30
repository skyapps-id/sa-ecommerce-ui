<script lang="ts">
	import type { Component } from 'svelte';
	import ArrowDownUpIcon from '@lucide/svelte/icons/arrow-down-up';
	import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import ChartLineIcon from '@lucide/svelte/icons/chart-line';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import CalendarSearchIcon from '@lucide/svelte/icons/calendar-search';
	import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import CreditCardIcon from '@lucide/svelte/icons/credit-card';
	import CoinsIcon from '@lucide/svelte/icons/coins';
	import CrownIcon from '@lucide/svelte/icons/crown';
	import HourglassIcon from '@lucide/svelte/icons/hourglass';
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import MedalIcon from '@lucide/svelte/icons/medal';
	import RepeatIcon from '@lucide/svelte/icons/repeat';
	import StarIcon from '@lucide/svelte/icons/star';
	import TimerIcon from '@lucide/svelte/icons/timer';
	import TimerOffIcon from '@lucide/svelte/icons/timer-off';
	import FlameIcon from '@lucide/svelte/icons/flame';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PackageIcon from '@lucide/svelte/icons/package';
	import PackagePlusIcon from '@lucide/svelte/icons/package-plus';
	import PercentIcon from '@lucide/svelte/icons/percent';
	import ReceiptIcon from '@lucide/svelte/icons/receipt';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import TagsIcon from '@lucide/svelte/icons/tags';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import TurtleIcon from '@lucide/svelte/icons/turtle';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import { REPORTS, type ReportKey, type TableReportCode } from '#lib/reports.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { canOpen } from '#lib/session.svelte.js';

	type Key = ReportKey | TableReportCode;
	const mr = $derived(t().reports);
	const groups: { key: keyof typeof mr.groups; reports: { key: Key; icon: Component }[] }[] = [
		{
			key: 'sales',
			reports: [
				{ key: 'sales-summary', icon: TrendingUpIcon },
				{ key: 'sales-transactions', icon: ReceiptIcon },
				{ key: 'sales-by-product', icon: ShoppingBagIcon },
				{ key: 'sales-by-category', icon: TagsIcon },
				{ key: 'sales-by-method', icon: CreditCardIcon },
				{ key: 'sales-by-courier', icon: TruckIcon },
				{ key: 'delivery-speed', icon: TimerIcon },
				{ key: 'sales-by-region', icon: MapPinIcon },
				{ key: 'sales-by-hour', icon: ClockIcon },
				{ key: 'sales-promotions', icon: TicketPercentIcon },
				{ key: 'sales-flash', icon: ZapIcon },
				{ key: 'flash-sessions', icon: FlameIcon },
				{ key: 'sales-unpaid', icon: TimerOffIcon },
				{ key: 'sales-cancelled', icon: CircleXIcon }
			]
		},
		{
			key: 'finance',
			reports: [
				{ key: 'profit', icon: ChartLineIcon },
				{ key: 'gateway', icon: CreditCardIcon },
				{ key: 'payments', icon: ListChecksIcon },
				{ key: 'cash-flow', icon: ArrowDownUpIcon },
				{ key: 'cash-book', icon: BookOpenIcon },
				{ key: 'expenses', icon: ReceiptTextIcon },
				{ key: 'tax-vat', icon: PercentIcon }
			]
		},
		{
			key: 'goods',
			reports: [
				{ key: 'stock', icon: PackageIcon },
				{ key: 'stock-as-of', icon: CalendarSearchIcon },
				{ key: 'stock-low', icon: TriangleAlertIcon },
				{ key: 'stock-movements', icon: ArrowLeftRightIcon },
				{ key: 'stock-slow', icon: TurtleIcon },
				{ key: 'stock-expiry', icon: CalendarClockIcon },
				{ key: 'stock-opname', icon: ClipboardCheckIcon }
			]
		},
		{
			key: 'purchases',
			reports: [
				{ key: 'purchases', icon: ShoppingCartIcon },
				{ key: 'purchases-by-product', icon: PackagePlusIcon },
				{ key: 'payables', icon: HourglassIcon }
			]
		},
		{
			key: 'customers',
			reports: [
				{ key: 'top-customers', icon: CrownIcon },
				{ key: 'customers-retention', icon: RepeatIcon },
				{ key: 'reviews-by-product', icon: StarIcon },
				{ key: 'loyalty-tiers', icon: MedalIcon },
				{ key: 'loyalty-points', icon: CoinsIcon }
			]
		}
	];

	const visible = $derived(
		groups
			.map((g) => ({ ...g, reports: g.reports.filter((r) => canOpen(`/reports/${r.key}`)) }))
			.filter((g) => g.reports.length > 0)
	);

	const own = (k: Key): k is ReportKey => (REPORTS as readonly string[]).includes(k);
	const title = (k: Key) => (own(k) ? mr[k].title : mr.tables[k].title);
	const about = (k: Key) => (own(k) ? mr[k].card : mr.tables[k].description);
</script>

{#each visible as g (g.key)}
	<section aria-labelledby="group-{g.key}">
		<h2
			id="group-{g.key}"
			class="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
		>
			{mr.groups[g.key]}
		</h2>
		<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
			{#each g.reports as r (r.key)}
				<li>
					<a
						href="/reports/{r.key}"
						class="flex h-full items-start gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/50 hover:bg-muted/40"
					>
						<span
							class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
						>
							<r.icon class="size-5" aria-hidden="true" />
						</span>
						<span class="min-w-0">
							<span class="block font-semibold">{title(r.key)}</span>
							<span class="mt-0.5 block text-muted-foreground">{about(r.key)}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/each}
