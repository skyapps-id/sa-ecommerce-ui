<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CircleStopIcon from '@lucide/svelte/icons/circle-stop';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { PromotionAction } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { promotionActions, stateBadge } from '#lib/promotions.js';
	import { formatQty } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import type { LayoutProps } from './$types';
	import { may } from '#lib/session.svelte.js';

	let { children }: LayoutProps = $props();

	const m = $derived(t());
	const mp = $derived(m.promotions);
	const id = $derived(page.params.id ?? '');
	const queryClient = useQueryClient();

	const promotionQ = createQuery(() => ({
		queryKey: ['promotions', 'detail', id],
		queryFn: () => api.admin.promotions.get(id)
	}));
	const p = $derived(promotionQ.data);
	const can = $derived(p ? promotionActions(p) : []);
	const tabs = $derived([
		{ href: `/promotions/${id}`, label: mp.tabs.rule },
		...(p?.kind === 'voucher'
			? [{ href: `/promotions/${id}/vouchers`, label: mp.tabs.vouchers }]
			: []),
		{ href: `/promotions/${id}/orders`, label: mp.tabs.orders }
	]);
	const count = (n: number) => formatQty(n, locale.current);
	const usage = $derived(
		p && p.used > 0
			? `${mp.used} ${p.usage_limit ? mp.usedOf(count(p.used), count(p.usage_limit)) : mp.times(count(p.used))} · ${mp.given} ${formatRupiah(p.discount_total)}`
			: undefined
	);

	let asking = $state<'end' | 'remove' | null>(null);

	const setStatus = createMutation(() => ({
		mutationFn: (action: PromotionAction) => api.admin.promotions.setStatus(id, action),
		onSuccess: (saved, action) => {
			queryClient.setQueryData(['promotions', 'detail', id], saved);
			void queryClient.invalidateQueries({ queryKey: ['promotions', 'list'] });
			asking = null;
			toast.success(
				action === 'activate' ? mp.activated : action === 'pause' ? mp.paused : mp.ended
			);
		},
		onError: (e) => {
			asking = null;
			const details = fieldErrors(e);
			if (details.code) {
				toast.error(mp.needsCode);
				void goto(`/promotions/${id}/vouchers`);
			} else toast.error(details.ends_at ? mp.pastNote : errorMessage(e));
		}
	}));
	const remove = createMutation(() => ({
		mutationFn: () => api.admin.promotions.remove(id),
		onSuccess: async () => {
			toast.success(mp.deleted);
			void queryClient.invalidateQueries({ queryKey: ['promotions', 'list'] });
			await goto('/promotions', { replace: true });
			queryClient.removeQueries({ queryKey: ['promotions', 'detail', id] });
		},
		onError: (e) => {
			asking = null;
			toast.error(errorMessage(e));
		}
	}));
	const busy = $derived(setStatus.isPending || remove.isPending);
</script>

{#if promotionQ.isPending}
	<Skeleton class="h-8 w-64" />
	<Skeleton class="h-96 w-full" />
{:else if promotionQ.isError}
	<div class="rounded-lg border py-10 text-center">
		<p class="text-destructive">{errorMessage(promotionQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/promotions">{mp.backToList}</Button>
	</div>
{:else if p}
	<PageHeader
		back={{ href: '/promotions', label: mp.backToList }}
		title={p.name}
		description={usage}
	>
		{#snippet actions()}
			<Badge variant={stateBadge[p.state]}>{mp.states[p.state]}</Badge>
			{@render buttons()}
		{/snippet}
	</PageHeader>
	<SubTabs label={mp.tabsLabel} {tabs} />

	{@render children()}
{/if}

{#snippet buttons()}
	{#if p && may('promotion.manage')}
		{#if can.includes('activate')}
			<Button size="sm" disabled={busy} onclick={() => setStatus.mutate('activate')}>
				<PlayIcon aria-hidden="true" />
				{p.status === 'paused' ? mp.resume : mp.activate}
			</Button>
		{/if}
		{#if can.includes('pause')}
			<Button size="sm" variant="outline" disabled={busy} onclick={() => setStatus.mutate('pause')}>
				<PauseIcon aria-hidden="true" />
				{mp.pause}
			</Button>
		{/if}
		{#if can.includes('end')}
			<Button size="sm" variant="outline" disabled={busy} onclick={() => (asking = 'end')}>
				<CircleStopIcon aria-hidden="true" />
				{mp.end}
			</Button>
		{/if}
		{#if p.used === 0}
			<Button
				size="icon-sm"
				variant="ghost"
				class="text-destructive hover:text-destructive"
				disabled={busy}
				aria-label={mp.remove}
				title={mp.remove}
				onclick={() => (asking = 'remove')}
			>
				<Trash2Icon aria-hidden="true" />
			</Button>
		{/if}
	{/if}
{/snippet}

<AlertDialog.Root open={asking !== null} onOpenChange={(o) => !o && (asking = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				{asking === 'remove' ? mp.deleteTitle(p?.name ?? '') : mp.endTitle(p?.name ?? '')}
			</AlertDialog.Title>
			<AlertDialog.Description>
				{asking === 'remove' ? mp.deleteText : mp.endText}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={busy}
				onclick={() => (asking === 'remove' ? remove.mutate() : setStatus.mutate('end'))}
			>
				{asking === 'remove' ? m.common.delete : mp.end}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
