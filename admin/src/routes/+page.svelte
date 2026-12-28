<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import FolderTreeIcon from '@lucide/svelte/icons/folder-tree';
	import ImageOffIcon from '@lucide/svelte/icons/image-off';
	import PackageIcon from '@lucide/svelte/icons/package';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { api } from '#lib/api.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import { cn } from '#lib/utils.js';

	/** At or below this many units a product shows up under "low stock". */
	const LOW_STOCK = 5;
	/** The API's page limit: counts above it show as "100+". */
	const PAGE = 100;

	const m = $derived(t());
	const md = $derived(m.dashboard);

	const activeQ = createQuery(() => ({
		queryKey: ['products', 'list', { status: 'active', page: 1, limit: PAGE }],
		queryFn: () => api.admin.products.list({ status: 'active', page: 1, limit: PAGE })
	}));
	const anyProductQ = createQuery(() => ({
		queryKey: ['products', 'list', { page: 1, limit: 1 }],
		queryFn: () => api.admin.products.list({ page: 1, limit: 1 })
	}));
	const categoryQ = createQuery(() => ({
		queryKey: ['categories', 'list', { page: 1, limit: 1 }],
		queryFn: () => api.admin.categories.list({ page: 1, limit: 1 })
	}));

	// Only the counts are needed: one row is enough.
	const ordersQ = createQuery(() => ({
		queryKey: ['orders', 'list', { counts: true }],
		queryFn: () => api.admin.orders.list({ limit: 1 })
	}));

	const draftQ = createQuery(() => ({
		queryKey: ['products', 'list', { status: 'draft', page: 1, limit: PAGE }],
		queryFn: () => api.admin.products.list({ status: 'draft', page: 1, limit: PAGE })
	}));
	const archivedQ = createQuery(() => ({
		queryKey: ['products', 'list', { status: 'archived', page: 1, limit: PAGE }],
		queryFn: () => api.admin.products.list({ status: 'archived', page: 1, limit: PAGE })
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

	// Metrics without an API stay "-": no made-up numbers.
	const metrics = $derived([
		{
			label: md.activeProducts,
			icon: PackageIcon,
			tone: 'bg-primary/10 text-primary',
			value: activeCount,
			loading: activeQ.isPending,
			note: md.activeNote,
			href: '/products'
		},
		{
			label: md.salesToday,
			icon: WalletIcon,
			tone: 'bg-chart-2/10 text-chart-2',
			value: null,
			loading: false,
			note: md.availableLater
		},
		{
			label: md.newOrders,
			icon: ShoppingBagIcon,
			tone: 'bg-chart-3/10 text-chart-3',
			value: ordersQ.data ? String(ordersQ.data.counts.PAID ?? 0) : null,
			loading: ordersQ.isPending,
			note: md.newOrdersNote,
			href: '/orders?status=PAID'
		}
	]);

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
	<title>{m.nav.dashboard} | {m.layout.appName}</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<p class="text-sm font-medium text-muted-foreground">{today}</p>
		<h1 class="mt-1 text-2xl font-bold tracking-tight">
			{greeting}{firstName ? `, ${firstName}` : ''}
		</h1>
		<p class="mt-1 text-muted-foreground">{md.description}</p>
	</div>
	<div class="flex gap-2">
		<Button variant="outline" href="/categories">
			<FolderTreeIcon aria-hidden="true" />
			{m.nav.categories}
		</Button>
		<Button href="/products/new">
			<PlusIcon aria-hidden="true" />
			{md.addProduct}
		</Button>
	</div>
</div>

<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
	{#each metrics as metric (metric.label)}
		<Card.Root class="gap-0 py-5">
			<Card.Content class="px-5">
				<div class="flex items-start justify-between gap-3">
					<p class="text-sm font-medium text-muted-foreground">{metric.label}</p>
					<span class={cn('grid size-9 place-items-center rounded-lg', metric.tone)}>
						<metric.icon class="size-[18px]" aria-hidden="true" />
					</span>
				</div>
				{#if metric.loading}
					<Skeleton class="mt-1 h-8 w-16" />
				{:else}
					<p
						class={cn(
							'mt-1 text-3xl font-bold tracking-tight tabular-nums',
							metric.value === null && 'text-muted-foreground/60'
						)}
					>
						{metric.value ?? '-'}
					</p>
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

	{#if !stepsLoading && doneCount === steps.length}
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
								{#if step.done}<CheckIcon class="size-3.5" aria-hidden="true" />{:else}{i + 1}{/if}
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
