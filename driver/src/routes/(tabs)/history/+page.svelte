<script lang="ts">
	import { createInfiniteQuery, createQuery } from '@tanstack/svelte-query';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import TripRow from '#lib/components/TripRow.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import WeekChart from '#lib/components/WeekChart.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';

	const m = $derived(own());
	const mc = $derived(t().common);

	const sumQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'summary'],
		queryFn: () => api.admin.delivery.mySummary()
	}));
	const doneQ = createInfiniteQuery(() => ({
		queryKey: ['trips', 'mine', 'done'],
		queryFn: ({ pageParam }) =>
			api.admin.delivery.mine({ status: ['done'], page: pageParam, limit: 20 }),
		initialPageParam: 1,
		getNextPageParam: (last, pages) => (last.pagination.has_more ? pages.length + 1 : undefined)
	}));
	const done = $derived(doneQ.data?.pages.flatMap((p) => p.list) ?? []);
</script>

<svelte:head><title>{m.history.title}{brand.name ? ` | ${brand.name}` : ''}</title></svelte:head>

<h1 class="text-title font-bold tracking-tight">{m.history.title}</h1>

{#if doneQ.isPending}
	<Skeleton class="h-64 w-full rounded-2xl" />
	<Skeleton class="h-64 w-full rounded-2xl" />
{:else if doneQ.isError}
	<div class="rounded-2xl border bg-card p-6 text-center" role="alert">
		<p class="text-base text-destructive">{errorMessage(doneQ.error)}</p>
		<Button variant="outline" class="mt-4 h-12" onclick={() => doneQ.refetch()}>{mc.retry}</Button>
	</div>
{:else if !done.length}
	<div class="flex flex-col items-center rounded-2xl border bg-card px-6 py-10 text-center">
		<Vehicle />
		<h2 class="mt-4 text-base font-bold">{m.history.empty}</h2>
		<p class="mt-1 text-base text-muted-foreground">{m.history.emptyHelp}</p>
	</div>
{:else}
	<div class="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
		{#if sumQ.data}<WeekChart days={sumQ.data.days} />{/if}
		<section
			class="overflow-hidden rounded-2xl border bg-card shadow-sm"
			aria-labelledby="done-title"
		>
			<h2 id="done-title" class="border-b p-4 text-base font-semibold">{m.history.trips}</h2>
			<ul class="divide-y">
				{#each done as r (r.id)}<li><TripRow trip={r} /></li>{/each}
			</ul>
			{#if doneQ.hasNextPage}
				<div class="border-t p-3">
					<Button
						variant="ghost"
						class="h-12 w-full text-primary"
						disabled={doneQ.isFetchingNextPage}
						onclick={() => doneQ.fetchNextPage()}
					>
						{m.history.more}
					</Button>
				</div>
			{/if}
		</section>
	</div>
{/if}
