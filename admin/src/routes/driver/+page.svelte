<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import PackageIcon from '@lucide/svelte/icons/package';
	import type { Trip } from '@sa-ecommerce/api';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { adminName } from '#lib/brand.svelte.js';
	import { tripVariant } from '#lib/delivery.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery);
	const mv = $derived(md.drive);

	const openQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'open'],
		queryFn: () => api.admin.delivery.mine({ status: ['on_road', 'assigned'], limit: 50 }),
		refetchInterval: 20_000,
		refetchOnWindowFocus: true
	}));
	const doneQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'done'],
		queryFn: () => api.admin.delivery.mine({ status: ['done'], limit: 10 })
	}));
	// The one under way first.
	const open = $derived(
		[...(openQ.data?.list ?? [])].sort(
			(a, b) => Number(b.status === 'on_road') - Number(a.status === 'on_road')
		)
	);
	const done = $derived(doneQ.data?.list ?? []);
</script>

<svelte:head><title>{mv.title} | {adminName()}</title></svelte:head>

{#snippet card(r: Trip)}
	<a
		href="/driver/{r.id}"
		class="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-xs active:bg-muted/50"
	>
		<span class="min-w-0 flex-1">
			<span class="flex items-center gap-2">
				<span class="font-semibold">{mv.stopsN(r.stop_count)}</span>
				<Badge variant={tripVariant(r.status)}>{md.status[r.status]}</Badge>
			</span>
			<span class="mt-0.5 block text-sm text-muted-foreground">
				{formatDateTime(r.created_at, locale.current)}
			</span>
			{#if r.status !== 'assigned'}
				<span class="mt-0.5 block text-sm">
					{md.delivered(r.delivered_count, r.stop_count)}{r.failed_count
						? ` · ${md.failedN(r.failed_count)}`
						: ''}
				</span>
			{/if}
			{#if r.notes}
				<span class="mt-1 block text-sm wrap-break-word italic">{r.notes}</span>
			{/if}
			{#if Number(r.cash_held) > 0}
				<span class="mt-1 block text-sm font-medium text-warning-text">
					{md.detail.held}: {formatRupiah(r.cash_held)}
				</span>
			{/if}
		</span>
		<ChevronRightIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
	</a>
{/snippet}

<div>
	<h1 class="text-2xl font-bold tracking-tight">{mv.hello(session.admin?.name ?? '')}</h1>
	{#if openQ.data}<p class="mt-0.5 text-muted-foreground">{mv.today(open.length)}</p>{/if}
</div>

{#if openQ.isPending}
	<Skeleton class="h-28 w-full rounded-xl" />
{:else if openQ.isError}
	<div class="rounded-xl border bg-card py-8 text-center">
		<p class="text-destructive">{errorMessage(openQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => openQ.refetch()}>{m.common.retry}</Button>
	</div>
{:else if open.length === 0}
	<div class="rounded-xl border border-dashed px-4 py-12 text-center">
		<PackageIcon class="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
		<p class="mt-3 font-medium">{mv.empty}</p>
		<p class="mt-1 text-sm text-muted-foreground">{mv.emptyHelp}</p>
	</div>
{:else}
	<div class="space-y-3">
		{#each open as r (r.id)}{@render card(r)}{/each}
	</div>
{/if}

{#if done.length}
	<section class="space-y-3">
		<h2 class="text-sm font-semibold text-muted-foreground">{mv.history}</h2>
		{#each done as r (r.id)}{@render card(r)}{/each}
	</section>
{/if}
