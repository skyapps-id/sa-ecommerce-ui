<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import LinkIcon from '@lucide/svelte/icons/link';
	import GalleryHorizontalIcon from '@lucide/svelte/icons/gallery-horizontal';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { PUBLIC_FRONT_URL } from '$app/env/public';
	import type { Banner } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import BannerFormDialog from '#lib/components/banners/BannerFormDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { bannerState, MAX_LIVE, moved, type BannerState } from '#lib/banners.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mb = $derived(m.banners);

	const queryClient = useQueryClient();
	const listQ = createQuery(() => ({
		queryKey: ['banners'],
		queryFn: () => api.admin.banners.list()
	}));

	const BADGE: Record<BannerState, 'success' | 'warning' | 'muted'> = {
		live: 'success',
		scheduled: 'warning',
		ended: 'muted',
		inactive: 'muted'
	};

	function schedule(b: Banner): string {
		const fmt = (iso: string) => formatDateTime(iso, locale.current);
		if (b.starts_at && b.ends_at) return mb.range(fmt(b.starts_at), fmt(b.ends_at));
		if (b.starts_at) return mb.from(fmt(b.starts_at));
		if (b.ends_at) return mb.until(fmt(b.ends_at));
		return mb.always;
	}

	const rows = $derived(
		(listQ.data?.list ?? []).map((b) => ({ ...b, state: bannerState(b), when: schedule(b) }))
	);
	const liveCount = $derived(rows.filter((b) => b.state === 'live').length);

	let formOpen = $state(false);
	let editing = $state<Banner | null>(null);
	let deleting = $state<Banner | null>(null);

	function openCreate() {
		editing = null;
		formOpen = true;
	}

	function openEdit(b: Banner) {
		editing = b;
		formOpen = true;
	}

	const reorder = createMutation(() => ({
		mutationFn: (ids: string[]) => api.admin.banners.reorder(ids),
		onSuccess: (data) => {
			queryClient.setQueryData(['banners'], data);
			toast.success(mb.reordered);
		},
		onError: (e) => {
			toast.error(errorMessage(e));
			queryClient.invalidateQueries({ queryKey: ['banners'] });
		}
	}));

	function move(i: number, by: -1 | 1) {
		const list = listQ.data?.list ?? [];
		const ids = moved(
			list.map((b) => b.id),
			i,
			by
		);
		// Show the new order at once; the server's answer replaces it.
		const byId = new Map(list.map((b) => [b.id, b]));
		queryClient.setQueryData(['banners'], { list: ids.map((id) => byId.get(id)!) });
		reorder.mutate(ids);
	}

	const remove = createMutation(() => ({
		mutationFn: (id: string) => api.admin.banners.remove(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['banners'] });
			toast.success(mb.deleted);
			deleting = null;
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<PageHeader title={mb.title} description={mb.description}>
	{#snippet actions()}
		<Button variant="outline" href="{PUBLIC_FRONT_URL}/" target="_blank" rel="noopener">
			<ExternalLinkIcon aria-hidden="true" />
			{mb.preview}
		</Button>
		<Button onclick={openCreate}>
			<PlusIcon aria-hidden="true" />
			{mb.add}
		</Button>
	{/snippet}
</PageHeader>

{#if listQ.isPending}
	<div class="space-y-3">
		{#each { length: 3 }, i (i)}
			<Skeleton class="h-28 w-full rounded-xl" />
		{/each}
	</div>
{:else if listQ.isError}
	<div class="rounded-xl border bg-card p-10 text-center">
		<p class="text-destructive">{errorMessage(listQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if rows.length === 0}
	<div
		class="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-14 text-center"
	>
		<span class="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
			<GalleryHorizontalIcon class="size-6" aria-hidden="true" />
		</span>
		<h2 class="mt-4 font-semibold">{mb.none}</h2>
		<p class="mt-1 max-w-md text-muted-foreground">{mb.noneText}</p>
		<Button class="mt-5" onclick={openCreate}>
			<PlusIcon aria-hidden="true" />
			{mb.add}
		</Button>
	</div>
{:else}
	<p class="text-muted-foreground" aria-live="polite">{mb.liveCount(liveCount, MAX_LIVE)}</p>
	<ol class="space-y-3">
		{#each rows as b, i (b.id)}
			<li
				class="grid gap-4 rounded-xl border bg-card p-3 shadow-xs sm:grid-cols-[14rem_1fr_auto] sm:items-center"
			>
				<div class="relative aspect-3/1 overflow-hidden rounded-lg bg-muted">
					<img
						src={b.image_url}
						alt=""
						class="size-full object-cover {b.state === 'live' ? '' : 'opacity-60'}"
						loading="lazy"
					/>
					<span
						class="absolute top-1.5 left-1.5 rounded-md bg-background/90 px-1.5 text-xs font-semibold tabular-nums"
					>
						<span class="sr-only">{mb.position(i + 1)}</span>
						<span aria-hidden="true">{i + 1}</span>
					</span>
				</div>

				<div class="min-w-0 space-y-1.5">
					<div class="flex flex-wrap items-center gap-2">
						<h2 class="truncate font-semibold">{b.title}</h2>
						<Badge variant={BADGE[b.state]}>
							{#if b.state === 'live'}
								<span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>
							{/if}
							{mb[b.state]}
						</Badge>
					</div>
					{#if b.translations.en?.title}
						<p class="truncate text-xs text-muted-foreground" lang="en">
							{b.translations.en.title}
						</p>
					{/if}
					<p class="flex items-center gap-1.5 text-muted-foreground">
						<CalendarClockIcon class="size-4 shrink-0" aria-hidden="true" />
						<span class="truncate">{b.when}</span>
					</p>
					<p class="flex items-center gap-1.5 text-muted-foreground">
						<LinkIcon class="size-4 shrink-0" aria-hidden="true" />
						{#if b.link_url}
							<span class="truncate font-mono text-xs">{b.link_url}</span>
						{:else}
							<span>{mb.noLink}</span>
						{/if}
					</p>
				</div>

				<div
					class="flex items-center justify-between gap-1 border-t pt-3 sm:flex-col sm:border-t-0 sm:pt-0"
				>
					<div class="flex gap-1">
						<Button
							variant="ghost"
							size="icon-sm"
							disabled={i === 0 || reorder.isPending}
							onclick={() => move(i, -1)}
							aria-label={mb.moveUp(b.title)}
						>
							<ArrowUpIcon aria-hidden="true" />
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							disabled={i === rows.length - 1 || reorder.isPending}
							onclick={() => move(i, 1)}
							aria-label={mb.moveDown(b.title)}
						>
							<ArrowDownIcon aria-hidden="true" />
						</Button>
					</div>
					<div class="flex gap-1">
						<Button
							variant="ghost"
							size="icon-sm"
							onclick={() => openEdit(b)}
							aria-label={mb.edit(b.title)}
						>
							<PencilIcon aria-hidden="true" />
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							class="text-destructive hover:text-destructive"
							onclick={() => (deleting = b)}
							aria-label={mb.remove(b.title)}
						>
							<Trash2Icon aria-hidden="true" />
						</Button>
					</div>
				</div>
			</li>
		{/each}
	</ol>
{/if}

<BannerFormDialog bind:open={formOpen} banner={editing} />

<AlertDialog.Root open={deleting !== null} onOpenChange={(o) => !o && (deleting = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mb.deleteTitle(deleting?.title ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{mb.deleteText}</AlertDialog.Description>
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
