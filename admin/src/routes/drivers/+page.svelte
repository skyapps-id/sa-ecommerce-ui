<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import BikeIcon from '@lucide/svelte/icons/bike';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import type { Driver } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import VehicleIcon from '#lib/components/delivery/VehicleIcon.svelte';
	import DriverDialog from '#lib/components/delivery/DriverDialog.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const md = $derived(m.delivery.drivers);

	const branch = new Filter();
	const driversQ = createQuery(() => ({
		queryKey: ['drivers', { branch: branch.id }],
		queryFn: () => branch.api.admin.delivery.drivers.list()
	}));
	const branches = useBranches();
	let open = $state(false);
	let editing = $state<Driver | null>(null);
	function edit(d: Driver | null) {
		editing = d;
		open = true;
	}
</script>

<PageHeader title={md.title} description={md.description}>
	{#snippet actions()}
		<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{md.add}</Button>
	{/snippet}
</PageHeader>

<BranchFilter filter={branch} class="w-full sm:w-52" />

{#if driversQ.isPending}
	<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
		{#each { length: 3 }, i (i)}<Skeleton class="h-36 rounded-xl" />{/each}
	</div>
{:else if driversQ.isError}
	<p class="rounded-xl border py-10 text-center text-destructive">{errorMessage(driversQ.error)}</p>
{:else if driversQ.data.length === 0}
	<div class="rounded-xl border border-dashed py-12 text-center">
		<BikeIcon class="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
		<p class="mt-3 font-medium">{md.none}</p>
		<p class="mt-1 text-sm text-muted-foreground">{md.noneHelp}</p>
	</div>
{:else}
	<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
		{#each driversQ.data as d (d.id)}
			<li class="flex flex-col rounded-xl border bg-card p-4 shadow-xs">
				<div class="flex items-start gap-3">
					<VehicleIcon vehicle={d.vehicle} class="size-18 shrink-0" />
					<div class="min-w-0 flex-1">
						<div class="flex items-center justify-between gap-2">
							<h2 class="truncate font-semibold">{d.name}</h2>
							<Badge variant={d.is_active ? 'success' : 'muted'}>
								{d.is_active ? m.common.active : m.common.inactive}
							</Badge>
						</div>
						<p class="text-sm text-muted-foreground">
							{md.vehicles[d.vehicle]}{d.plate_no ? ` · ${d.plate_no}` : ''}
						</p>
						{#if branches.known}
							<p class="truncate text-sm text-muted-foreground">{d.branch_name}</p>
						{/if}
						<p class="truncate text-sm">
							<a href="tel:{d.phone}" class="hover:underline">{d.phone}</a>
						</p>
					</div>
				</div>
				<div class="mt-3 flex items-center justify-between gap-3 border-t pt-3 text-sm">
					<a
						href="/delivery-trips?driver={d.id}&status=assigned,on_road{branch.link}"
						class="text-muted-foreground hover:text-foreground hover:underline"
					>
						{md.openTrips}: <span class="font-semibold text-foreground">{d.open_trips}</span>
					</a>
					<Button variant="ghost" size="sm" onclick={() => edit(d)}>
						<PencilIcon aria-hidden="true" />{m.delivery.detail.edit}
					</Button>
				</div>
			</li>
		{/each}
	</ul>
{/if}

<DriverDialog bind:open {editing} branch={branch.id} />
