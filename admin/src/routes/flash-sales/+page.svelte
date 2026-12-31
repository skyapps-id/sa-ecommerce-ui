<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import type { FlashSale, FlashSaleStatus } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { soldPercent } from '#lib/flashsales.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mf = $derived(m.flashSales);

	const queryClient = useQueryClient();
	const listQ = createQuery(() => ({
		queryKey: ['flash-sales'],
		queryFn: () => api.admin.flashSales.list(),
		// Status and sold counts move while a session runs.
		refetchInterval: 30_000
	}));
	const sales = $derived(
		(listQ.data?.list ?? []).map((s) => ({ ...s, pct: soldPercent(s.sold, s.quota) }))
	);

	const BADGE: Record<FlashSaleStatus, 'success' | 'warning' | 'muted'> = {
		live: 'success',
		scheduled: 'warning',
		ended: 'muted',
		inactive: 'muted'
	};

	let deleting = $state<FlashSale | null>(null);
	const remove = createMutation(() => ({
		mutationFn: (id: string) => api.admin.flashSales.remove(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['flash-sales'] });
			toast.success(mf.deleted);
			deleting = null;
		},
		onError: (e) => {
			deleting = null;
			toast.error(errorMessage(e));
		}
	}));

	const when = (s: FlashSale) =>
		`${formatDateTime(s.starts_at, locale.current)} – ${formatDateTime(s.ends_at, locale.current)}`;
</script>

<PageHeader title={mf.title} description={mf.description}>
	{#snippet actions()}
		{#if may('promotion.manage')}
			<Button href="/flash-sales/new">
				<PlusIcon aria-hidden="true" />
				{mf.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if listQ.isPending}
	<div class="space-y-3">
		{#each { length: 3 }, i (i)}
			<Skeleton class="h-32 w-full rounded-xl" />
		{/each}
	</div>
{:else if listQ.isError}
	<div class="rounded-xl border bg-card p-10 text-center">
		<p class="text-destructive">{errorMessage(listQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if sales.length === 0}
	<div
		class="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-14 text-center"
	>
		<span class="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
			<ZapIcon class="size-6" aria-hidden="true" />
		</span>
		<h2 class="mt-4 font-semibold">{mf.none}</h2>
		<p class="mt-1 max-w-md text-muted-foreground">{mf.noneText}</p>
		{#if may('promotion.manage')}
			<Button class="mt-5" href="/flash-sales/new">
				<PlusIcon aria-hidden="true" />
				{mf.add}
			</Button>
		{/if}
	</div>
{:else}
	<ul class="space-y-3">
		{#each sales as s (s.id)}
			<li class="rounded-xl border bg-card p-4 shadow-xs">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="min-w-0 space-y-1.5">
						<div class="flex flex-wrap items-center gap-2">
							<h2 class="truncate font-semibold">
								<a href="/flash-sales/{s.id}" class="hover:underline">{s.title}</a>
							</h2>
							<Badge variant={BADGE[s.status]}>
								{#if s.status === 'live'}
									<span
										class="size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none"
										aria-hidden="true"
									></span>
								{/if}
								{mf.status[s.status]}
							</Badge>
						</div>
						<p class="flex items-center gap-1.5 text-sm text-muted-foreground">
							<CalendarClockIcon class="size-4 shrink-0" aria-hidden="true" />
							<span>{when(s)}</span>
						</p>
					</div>
					<div class="flex gap-1">
						<Button
							variant="ghost"
							size="icon-sm"
							href="/flash-sales/{s.id}"
							aria-label={mf.edit(s.title)}
						>
							<PencilIcon aria-hidden="true" />
						</Button>
						{#if may('promotion.manage')}
							<Button
								variant="ghost"
								size="icon-sm"
								class="text-destructive hover:text-destructive"
								disabled={s.sold > 0}
								onclick={() => (deleting = s)}
								aria-label={mf.remove(s.title)}
							>
								<Trash2Icon aria-hidden="true" />
							</Button>
						{/if}
					</div>
				</div>

				<div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
					<div class="flex -space-x-2" aria-hidden="true">
						{#each s.items.slice(0, 5) as it (it.id)}
							<span class="size-10 overflow-hidden rounded-lg border-2 border-card bg-muted">
								{#if it.image_url}
									<img src={it.image_url} alt="" class="size-full object-cover" loading="lazy" />
								{:else}
									<span class="grid size-full place-items-center">
										<ImageIcon class="size-4 text-muted-foreground" />
									</span>
								{/if}
							</span>
						{/each}
						{#if s.items.length > 5}
							<span
								class="grid size-10 place-items-center rounded-lg border-2 border-card bg-secondary text-xs font-semibold"
							>
								+{s.items.length - 5}
							</span>
						{/if}
					</div>
					<p class="text-sm text-muted-foreground">{mf.products(s.item_count)}</p>
					<div class="min-w-48 flex-1 sm:max-w-xs">
						<div class="flex justify-between text-sm">
							<span>{mf.soldOf(s.sold, s.quota)}</span>
							<span class="text-muted-foreground tabular-nums">{s.pct}%</span>
						</div>
						<div class="mt-1 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
							<div class="h-full rounded-full bg-primary" style:width="{s.pct}%"></div>
						</div>
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/if}

<AlertDialog.Root open={deleting !== null} onOpenChange={(o) => !o && (deleting = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mf.deleteTitle(deleting?.title ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{mf.deleteText}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={remove.isPending}
				onclick={() => deleting && remove.mutate(deleting.id)}
			>
				{remove.isPending ? m.common.deleting : m.common.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
