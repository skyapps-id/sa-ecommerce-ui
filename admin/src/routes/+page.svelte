<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowDownRightIcon from '@lucide/svelte/icons/arrow-down-right';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import BoxesIcon from '@lucide/svelte/icons/boxes';
	import CheckIcon from '@lucide/svelte/icons/check';
	import FolderTreeIcon from '@lucide/svelte/icons/folder-tree';
	import ImageOffIcon from '@lucide/svelte/icons/image-off';
	import PackageIcon from '@lucide/svelte/icons/package';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import { formatRupiah, type SalesChannel, type SalesReportDays } from '@sa-ecommerce/api';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import FinanceCards from '#lib/components/dashboard/FinanceCards.svelte';
	import SalesChart from '#lib/components/dashboard/SalesChart.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { percentChange } from '#lib/dashboard.js';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { adminName } from '#lib/brand.svelte.js';
	import { visibleGroups } from '#lib/access.js';
	import { navGroups } from '#lib/nav.js';
	import { nativeSelect } from '#lib/stock.js';
	import { may, session } from '#lib/session.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	/** At or below this many units a product shows up under "low stock". */
	const LOW_STOCK = 5;
	/** The API's page limit: counts above it show as "100+". */
	const PAGE = 100;

	const m = $derived(t());
	const md = $derived(m.dashboard);

	// Everyone sees the parts their role covers.
	const products = $derived(may('product.view'));
	const orders = $derived(may('order.view'));
	const sales = $derived(may('report.sales'));
	const branch = new Filter();
	const shortcuts = $derived(sales ? [] : visibleGroups(session.admin, navGroups));

	const activeQ = createQuery(() => ({
		enabled: products,
		queryKey: ['products', 'list', { status: 'active', page: 1, limit: PAGE, branch: branch.id }],
		queryFn: () => branch.api.admin.products.list({ status: ['active'], page: 1, limit: PAGE })
	}));
	const anyProductQ = createQuery(() => ({
		enabled: products,
		queryKey: ['products', 'list', { page: 1, limit: 1 }],
		queryFn: () => api.admin.products.list({ page: 1, limit: 1 })
	}));
	const categoryQ = createQuery(() => ({
		enabled: products,
		queryKey: ['categories', 'list', { page: 1, limit: 1 }],
		queryFn: () => api.admin.categories.list({ page: 1, limit: 1 })
	}));

	// Only the counts are needed: one row is enough.
	const ordersQ = createQuery(() => ({
		enabled: orders,
		queryKey: ['orders', 'list', { counts: true, branch: branch.id }],
		queryFn: () => branch.api.admin.orders.list({ limit: 1 })
	}));

	let days = $state<SalesReportDays>(7);
	let channel = $state<SalesChannel>('');
	let view = $state<'chart' | 'table'>('chart');
	const salesQ = createQuery(() => ({
		enabled: sales,
		queryKey: ['reports', 'sales', days, branch.id, channel],
		queryFn: () => branch.api.admin.reports.sales(days, channel),
		placeholderData: (prev) => prev,
		refetchInterval: 60_000
	}));
	const report = $derived(salesQ.data);
	const periodChange = $derived(
		report ? percentChange(report.period.revenue, report.previous.revenue) : null
	);
	const dateFormat = $derived(
		new Intl.DateTimeFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', {
			weekday: 'short',
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC'
		})
	);
	const newestFirst = $derived(report ? [...report.daily].reverse() : []);

	const draftQ = createQuery(() => ({
		enabled: products,
		queryKey: ['products', 'list', { status: 'draft', page: 1, limit: PAGE }],
		queryFn: () => api.admin.products.list({ status: ['draft'], page: 1, limit: PAGE })
	}));
	const archivedQ = createQuery(() => ({
		enabled: products,
		queryKey: ['products', 'list', { status: 'archived', page: 1, limit: PAGE }],
		queryFn: () => api.admin.products.list({ status: ['archived'], page: 1, limit: PAGE })
	}));

	const active = $derived(activeQ.data?.list ?? []);
	const activeCount = $derived(
		activeQ.data ? `${active.length}${activeQ.data.pagination.has_more ? '+' : ''}` : null
	);
	const lowStock = $derived(
		active
			.filter((p) => (p.available ?? 0) <= LOW_STOCK)
			.sort((a, b) => (a.available ?? 0) - (b.available ?? 0))
			.slice(0, 6)
	);

	const hour = new Date().getHours();
	const greeting = $derived(
		hour < 11 ? md.morning : hour < 15 ? md.afternoon : hour < 19 ? md.evening : md.night
	);
	const firstName = $derived(session.admin?.name?.split(' ')[0] ?? '');
	const today = $derived(
		new Intl.DateTimeFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		}).format(new Date())
	);

	interface Metric {
		label: string;
		icon: typeof PackageIcon;
		tone: string;
		value: string | null;
		loading: boolean;
		note: string;
		href?: string;
		shown: boolean;
		/** Grid cell width on small screens. */
		span?: string;
		/** A second line of context under the value. */
		context?: string;
	}

	const allMetrics = $derived<Metric[]>([
		{
			// The same report as below, so the channel chosen there counts here too.
			label: channel ? `${md.salesToday} · ${m.reports.channels[channel]}` : md.salesToday,
			shown: sales,
			span: 'col-span-2 sm:col-span-3 xl:col-span-1',
			icon: WalletIcon,
			tone: 'bg-chart-2/10 text-chart-2',
			value: report ? formatRupiah(report.today.revenue) : null,
			loading: salesQ.isPending,
			note: report ? md.ordersItems(report.today.orders, report.today.items) : '',
			// Today is still running: a percentage against all of yesterday would mislead.
			context: report ? md.yesterday(formatRupiah(report.yesterday.revenue)) : undefined
		},
		{
			label: md.newOrders,
			shown: orders,
			icon: ShoppingBagIcon,
			tone: 'bg-chart-3/10 text-chart-3',
			value: ordersQ.data
				? String((ordersQ.data.counts.PAID ?? 0) + (ordersQ.data.counts.CONFIRMED ?? 0))
				: null,
			loading: ordersQ.isPending,
			note: md.newOrdersNote,
			href: `/orders?status=PAID,CONFIRMED${branch.link}`
		},
		{
			label: md.toShip,
			shown: orders,
			icon: BoxesIcon,
			tone: 'bg-warning/10 text-warning-text',
			value: ordersQ.data ? String(ordersQ.data.counts.PROCESSING ?? 0) : null,
			loading: ordersQ.isPending,
			note: md.toShipNote,
			href: `/orders?status=PROCESSING${branch.link}`
		},
		{
			label: md.activeProducts,
			shown: products,
			span: 'max-sm:col-span-2',
			icon: PackageIcon,
			tone: 'bg-primary/10 text-primary',
			value: activeCount,
			loading: activeQ.isPending,
			note: md.activeNote,
			href: '/products'
		}
	]);

	const metrics = $derived(allMetrics.filter((x) => x.shown));

	const steps = $derived([
		{
			title: md.stepCategory,
			text: md.stepCategoryText,
			done: (categoryQ.data?.list.length ?? 0) > 0,
			href: '/categories',
			action: md.manageCategories
		},
		{
			title: md.stepProduct,
			text: md.stepProductText,
			done: (anyProductQ.data?.list.length ?? 0) > 0,
			href: '/products/new',
			action: md.addProduct
		},
		{
			title: md.stepPublish,
			text: md.stepPublishText,
			done: active.length > 0,
			href: '/products',
			action: md.viewProducts
		}
	]);
	const doneCount = $derived(steps.filter((s) => s.done).length);

	// Products by status, for the catalog card once setup is done.
	const byStatus = $derived(
		[
			{ label: md.statusActive, q: activeQ, bar: 'bg-primary' },
			{ label: md.statusDraft, q: draftQ, bar: 'bg-warning' },
			{ label: md.statusArchived, q: archivedQ, bar: 'bg-muted-foreground/40' }
		].map((r) => ({
			label: r.label,
			bar: r.bar,
			count: r.q.data?.list.length ?? 0,
			more: r.q.data?.pagination.has_more ?? false
		}))
	);
	const statusTotal = $derived(byStatus.reduce((n, r) => n + r.count, 0));
	const stepsLoading = $derived(categoryQ.isPending || anyProductQ.isPending || activeQ.isPending);
</script>

<svelte:head>
	<title>{m.nav.dashboard} | {adminName()}</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<p class="text-sm font-medium text-muted-foreground">{today}</p>
		<h1 class="mt-1 text-2xl font-bold tracking-tight">
			{greeting}{firstName ? `, ${firstName}` : ''}
		</h1>
		<p class="mt-1 text-muted-foreground">{md.description}</p>
	</div>
	<div class="flex flex-wrap gap-2 max-sm:w-full">
		{#if metrics.length}
			<BranchFilter filter={branch} class="w-full sm:w-52" />
		{/if}
		{#if products}
			<Button variant="outline" href="/categories">
				<FolderTreeIcon aria-hidden="true" />
				{m.nav.categories}
			</Button>
		{/if}
		{#if may('product.manage')}
			<Button href="/products/new">
				<PlusIcon aria-hidden="true" />
				{md.addProduct}
			</Button>
		{/if}
	</div>
</div>

{#if metrics.length}
	<div
		class={cn(
			'grid grid-cols-2 gap-3 sm:gap-4',
			metrics.length === 4
				? 'sm:grid-cols-3 xl:grid-cols-4'
				: 'sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none'
		)}
	>
		{#each metrics as metric (metric.label)}
			<Card.Root
				class={cn(
					'gap-0 py-4 sm:py-5',
					metrics.length === 4 ? metric.span : 'max-sm:last:odd:col-span-2'
				)}
			>
				<Card.Content class="px-4 sm:px-5">
					<div class="flex items-start justify-between gap-3">
						<p class="text-sm font-medium text-muted-foreground">{metric.label}</p>
						<span class={cn('grid size-9 place-items-center rounded-lg', metric.tone)}>
							<metric.icon class="size-4.5" aria-hidden="true" />
						</span>
					</div>
					{#if metric.loading}
						<Skeleton class="mt-1 h-8 w-16" />
					{:else}
						<p
							class={cn(
								'mt-1 text-xl font-bold tracking-tight wrap-anywhere sm:text-2xl 2xl:text-3xl',
								metric.value === null && 'text-muted-foreground/60'
							)}
						>
							{metric.value ?? '-'}
						</p>
					{/if}
					{#if metric.context}
						<p class="mt-2 text-xs text-muted-foreground">{metric.context}</p>
					{/if}
					<p class="mt-2 text-xs text-muted-foreground">
						{#if metric.href}
							<a
								href={metric.href}
								class="inline-flex items-center gap-1 font-medium text-primary hover:underline"
							>
								{metric.note}
								<ArrowRightIcon class="size-3" aria-hidden="true" />
							</a>
						{:else}
							{metric.note}
						{/if}
					</p>
				</Card.Content>
			</Card.Root>
		{/each}
	</div>
{/if}

<FinanceCards {branch} />

{#if sales}
	<div class="grid gap-4 lg:grid-cols-5">
		<Card.Root class="gap-4 lg:col-span-3">
			<Card.Header class="flex flex-wrap items-start justify-between gap-3">
				<div class="min-w-0 flex-1 basis-64">
					<Card.Title>{md.salesTitle}</Card.Title>
					<Card.Description>{md.salesText}</Card.Description>
				</div>
				<div class="flex flex-wrap gap-2">
					<label for="sales-channel" class="sr-only">{m.reports.channel}</label>
					<select id="sales-channel" bind:value={channel} class={cn(nativeSelect, 'w-auto')}>
						<option value="">{m.reports.allChannels}</option>
						<option value="online">{m.reports.channels.online}</option>
						<option value="store">{m.reports.channels.store}</option>
						<option value="shopee">{m.reports.channels.shopee}</option>
					</select>
					{@render segmented(
						md.periodLabel,
						[7, 30, 90].map((d) => ({ value: d, label: md.days(d) })),
						days,
						(v) => (days = v as SalesReportDays)
					)}
					{@render segmented(
						md.viewAs,
						[
							{ value: 'chart', label: md.showChart },
							{ value: 'table', label: md.showTable }
						],
						view,
						(v) => (view = v as 'chart' | 'table')
					)}
				</div>
			</Card.Header>
			<Card.Content class="space-y-5">
				{#if salesQ.isError && !report}
					<div class="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
						<p class="text-destructive">{md.salesFailed}</p>
						<Button variant="outline" size="sm" class="mt-2" onclick={() => salesQ.refetch()}>
							{m.common.retry}
						</Button>
					</div>
				{:else if !report}
					<Skeleton class="h-10 w-48" />
					<Skeleton class="h-60 w-full" />
				{:else}
					<div class="flex flex-wrap items-end gap-x-8 gap-y-3">
						<div>
							<p class="text-4xl font-bold tracking-tight">{formatRupiah(report.period.revenue)}</p>
							{@render change(periodChange, md.vsPrevious(report.days), 'mt-1')}
						</div>
						<dl class="grid grid-cols-3 gap-4 text-sm max-sm:w-full sm:flex sm:gap-6">
							<div>
								<dt class="text-xs whitespace-nowrap text-muted-foreground">{md.orders}</dt>
								<dd class="font-semibold tabular-nums">{report.period.orders}</dd>
							</div>
							<div>
								<dt class="text-xs whitespace-nowrap text-muted-foreground">{md.avgOrder}</dt>
								<dd class="font-semibold tabular-nums">
									{formatRupiah(report.period.average_order)}
								</dd>
							</div>
							<div>
								<dt class="text-xs whitespace-nowrap text-muted-foreground">{md.itemsSold}</dt>
								<dd class="font-semibold tabular-nums">{report.period.items}</dd>
							</div>
						</dl>
					</div>
					<div class={cn('transition-opacity', salesQ.isPlaceholderData && 'opacity-50')}>
						{#if view === 'chart'}
							<SalesChart daily={report.daily} />
						{:else}
							<div class="max-h-60 overflow-auto rounded-md border">
								<table class="w-full text-sm">
									<thead class="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
										<tr>
											<th class="px-3 py-2 font-medium">{md.date}</th>
											<th class="px-3 py-2 text-right font-medium">{md.revenue}</th>
											<th class="px-3 py-2 text-right font-medium">{md.orders}</th>
											<th class="px-3 py-2 text-right font-medium">{md.itemsSold}</th>
										</tr>
									</thead>
									<tbody class="divide-y tabular-nums">
										{#each newestFirst as d (d.date)}
											<tr class={cn(d.orders === 0 && 'text-muted-foreground')}>
												<td class="px-3 py-2">
													{dateFormat.format(new Date(`${d.date}T00:00:00Z`))}
												</td>
												<td class="px-3 py-2 text-right">{formatRupiah(d.revenue)}</td>
												<td class="px-3 py-2 text-right">{d.orders}</td>
												<td class="px-3 py-2 text-right">{d.items}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root class="lg:col-span-2">
			<Card.Header>
				<Card.Title>{md.topTitle}</Card.Title>
				<Card.Description>{md.topText(days)}</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if !report}
					<div class="space-y-3">
						{#each [0, 1, 2, 3] as i (i)}<Skeleton class="h-12 w-full" />{/each}
					</div>
				{:else if report.top_products.length === 0}
					<div class="flex flex-col items-center rounded-lg border border-dashed py-10 text-center">
						<ShoppingBagIcon class="size-6 text-muted-foreground" aria-hidden="true" />
						<p class="mt-2 text-sm text-muted-foreground">{md.topNone}</p>
					</div>
				{:else}
					<ol class="divide-y">
						{#each report.top_products as p, i (p.product_id)}
							<li>
								<a
									href="/products/{p.product_id}"
									class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60"
								>
									<span
										class="w-4 shrink-0 text-center text-sm font-semibold text-muted-foreground tabular-nums"
									>
										{i + 1}
									</span>
									{#if p.image_url}
										<img
											src={p.image_url}
											alt=""
											class="size-10 shrink-0 rounded-md bg-white object-cover ring-1 ring-border"
											loading="lazy"
										/>
									{:else}
										<span class="grid size-10 shrink-0 place-items-center rounded-md bg-muted">
											<ImageOffIcon class="size-4 text-muted-foreground" aria-hidden="true" />
										</span>
									{/if}
									<span class="min-w-0 flex-1">
										<span class="block truncate font-medium">{p.name}</span>
										<span class="block text-xs text-muted-foreground tabular-nums">
											{formatRupiah(p.revenue)}
										</span>
									</span>
									<Badge variant="secondary" class="tabular-nums">{md.sold(p.quantity)}</Badge>
								</a>
							</li>
						{/each}
					</ol>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
{/if}

{#if products}
	<div class="grid gap-4 lg:grid-cols-5">
		<Card.Root class="lg:col-span-3">
			<Card.Header class="flex flex-row items-start justify-between gap-3">
				<div>
					<Card.Title class="flex items-center gap-2">
						<TriangleAlertIcon class="size-4 text-warning" aria-hidden="true" />
						{md.lowStockTitle}
					</Card.Title>
					<Card.Description>{md.lowStockText(LOW_STOCK)}</Card.Description>
				</div>
				<Button variant="ghost" size="sm" href="/products">
					{md.viewProducts}
					<ArrowRightIcon aria-hidden="true" />
				</Button>
			</Card.Header>
			<Card.Content>
				{#if activeQ.isPending}
					<div class="space-y-3">
						{#each [0, 1, 2] as i (i)}<Skeleton class="h-12 w-full" />{/each}
					</div>
				{:else if lowStock.length === 0}
					<div class="flex flex-col items-center rounded-lg border border-dashed py-8 text-center">
						<span
							class="grid size-10 place-items-center rounded-full bg-success/10 text-success-text"
						>
							<CheckIcon class="size-5" aria-hidden="true" />
						</span>
						<p class="mt-3 font-medium">{md.lowStockNone}</p>
						<p class="text-sm text-muted-foreground">{md.lowStockNoneText}</p>
					</div>
				{:else}
					<ul class="divide-y">
						{#each lowStock as p (p.id)}
							<li>
								<a
									href="/products/{p.id}"
									class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60"
								>
									{#if p.image_url}
										<img
											src={p.image_url}
											alt=""
											class="size-10 shrink-0 rounded-md bg-white object-cover ring-1 ring-border"
											loading="lazy"
										/>
									{:else}
										<span class="grid size-10 shrink-0 place-items-center rounded-md bg-muted">
											<ImageOffIcon class="size-4 text-muted-foreground" aria-hidden="true" />
										</span>
									{/if}
									<span class="min-w-0 flex-1">
										<span class="block truncate font-medium">{p.name}</span>
										<span class="block truncate text-xs text-muted-foreground">
											{p.category?.name}
										</span>
									</span>
									<Badge variant={(p.available ?? 0) === 0 ? 'destructive' : 'warning'}>
										{(p.available ?? 0) === 0 ? md.outOfStock : md.left(p.available ?? 0)}
									</Badge>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</Card.Content>
		</Card.Root>

		{#if !may('product.manage') || (!stepsLoading && doneCount === steps.length)}
			<Card.Root class="lg:col-span-2">
				<Card.Header>
					<Card.Title>{md.catalogTitle}</Card.Title>
					<Card.Description>{md.catalogText}</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-5">
					<div class="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
						{#each byStatus as r (r.label)}
							{#if r.count > 0}
								<div class={r.bar} style:width="{(r.count / statusTotal) * 100}%"></div>
							{/if}
						{/each}
					</div>
					<ul class="space-y-3">
						{#each byStatus as r (r.label)}
							<li class="flex items-center gap-3">
								<span class={cn('size-2.5 rounded-full', r.bar)} aria-hidden="true"></span>
								<span class="flex-1 text-muted-foreground">{r.label}</span>
								<span class="font-semibold tabular-nums">{r.count}{r.more ? '+' : ''}</span>
							</li>
						{/each}
					</ul>
					<div class="grid grid-cols-2 gap-2 border-t pt-4">
						<Button variant="outline" size="sm" href="/products?status=draft">
							{md.reviewDrafts}
						</Button>
						<Button variant="outline" size="sm" href="/categories">
							{md.manageCategories}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>
		{:else}
			<Card.Root class="lg:col-span-2">
				<Card.Header>
					<Card.Title>{md.setupTitle}</Card.Title>
					<Card.Description>{md.setupProgress(doneCount, steps.length)}</Card.Description>
					<div
						class="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
						role="progressbar"
						aria-valuemin={0}
						aria-valuemax={steps.length}
						aria-valuenow={doneCount}
						aria-label={md.setupTitle}
					>
						<div
							class="h-full rounded-full bg-primary transition-[width] duration-300"
							style:width="{(doneCount / steps.length) * 100}%"
						></div>
					</div>
				</Card.Header>
				<Card.Content>
					<ol class="space-y-1">
						{#each steps as step, i (step.title)}
							<li class="flex gap-3 rounded-lg p-2">
								<span
									class={cn(
										'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold',
										step.done
											? 'border-primary bg-primary text-primary-foreground'
											: 'text-muted-foreground'
									)}
								>
									{#if step.done}<CheckIcon class="size-3.5" aria-hidden="true" />{:else}{i +
											1}{/if}
								</span>
								<div class="min-w-0 flex-1">
									<p class={cn('font-medium', step.done && 'text-muted-foreground line-through')}>
										{step.title}
										<span class="sr-only">{step.done ? md.done : ''}</span>
									</p>
									{#if !step.done && !stepsLoading}
										<p class="text-xs text-muted-foreground">{step.text}</p>
										<a
											href={step.href}
											class="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
										>
											{step.action}
											<ArrowRightIcon class="size-3" aria-hidden="true" />
										</a>
									{/if}
								</div>
							</li>
						{/each}
					</ol>
				</Card.Content>
			</Card.Root>
		{/if}
	</div>
{/if}

{#if shortcuts.length}
	<Card.Root>
		<Card.Header>
			<Card.Title>{m.access.shortcuts}</Card.Title>
			<Card.Description>{m.access.shortcutsText}</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-5">
			{#each shortcuts as g (g.label)}
				<section aria-label={m.nav[g.label]}>
					<h2 class="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						{m.nav[g.label]}
					</h2>
					<ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
						{#each g.items as item (item.href)}
							<li>
								<a
									href={item.href}
									class="flex h-full items-center gap-2.5 rounded-lg border px-3 py-2.5 font-medium transition-colors hover:border-primary/50 hover:bg-muted/40"
								>
									<item.icon class="size-4.5 shrink-0 text-primary" aria-hidden="true" />
									<span class="min-w-0">{m.nav[item.label]}</span>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</Card.Content>
	</Card.Root>
{:else if !session.admin?.role}
	<Card.Root>
		<Card.Content class="py-6 text-center text-muted-foreground">
			{m.access.noRoleText}
		</Card.Content>
	</Card.Root>
{/if}

{#snippet change(pct: number | null, against: string, cls: string)}
	<p class={cn('flex items-center gap-1 text-xs', cls)}>
		{#if pct === null}
			<span class="text-muted-foreground">{md.noCompare}</span>
		{:else}
			<span
				class={cn(
					'inline-flex items-center gap-0.5 font-semibold tabular-nums',
					pct > 0 && 'text-success-text',
					pct < 0 && 'text-destructive',
					pct === 0 && 'text-muted-foreground'
				)}
			>
				{#if pct > 0}
					<ArrowUpRightIcon class="size-3.5" aria-hidden="true" />+{pct}%
				{:else if pct < 0}
					<ArrowDownRightIcon class="size-3.5" aria-hidden="true" />{pct}%
				{:else}
					0%
				{/if}
			</span>
			<span class="text-muted-foreground">{against}</span>
		{/if}
	</p>
{/snippet}

{#snippet segmented(
	label: string,
	options: { value: string | number; label: string }[],
	current: string | number,
	onpick: (v: string | number) => void
)}
	<div role="group" aria-label={label} class="inline-flex rounded-lg border bg-muted/50 p-0.5">
		{#each options as o (o.value)}
			<button
				type="button"
				aria-pressed={current === o.value}
				class={cn(
					'h-8 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
					current === o.value && 'bg-background text-foreground shadow-sm'
				)}
				onclick={() => onpick(o.value)}
			>
				{o.label}
			</button>
		{/each}
	</div>
{/snippet}
