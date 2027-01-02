<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import StoreIcon from '@lucide/svelte/icons/store';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import type { MarketplaceApp, MarketplaceShop } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import ShopDialog from './ShopDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { sellerCenter, shopBadge } from '#lib/marketplace.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	let { app }: { app: MarketplaceApp } = $props();

	const m = $derived(t());
	const ms = $derived(m.marketplace.settings);
	const queryClient = useQueryClient();
	const KEY = ['marketplace', 'shops'];

	const shopsQ = createQuery(() => ({
		queryKey: KEY,
		queryFn: () => api.admin.marketplace.shops(),
		// Reading goes on at the server; the numbers follow.
		refetchInterval: (q) => (q.state.data?.some((s) => s.syncing) ? 2000 : 30_000)
	}));
	const shops = $derived(shopsQ.data ?? []);

	let dialogOpen = $state(false);
	let editing = $state.raw<MarketplaceShop | undefined>();
	let leaving = $state.raw<MarketplaceShop | undefined>();
	let leaveOpen = $state(false);
	let busy = $state('');

	function put(next: MarketplaceShop) {
		queryClient.setQueryData<MarketplaceShop[]>(KEY, (list) =>
			list?.map((s) => (s.id === next.id ? next : s))
		);
		void queryClient.invalidateQueries({ queryKey: ['marketplace'] });
	}

	async function run(what: string, action: () => Promise<void>) {
		busy = what;
		try {
			await action();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = '';
		}
	}
	const sync = (s: MarketplaceShop) =>
		run(`sync ${s.id}`, async () => put(await api.admin.marketplace.sync(s.id)));
	const links = (s: MarketplaceShop) =>
		run(`links ${s.id}`, async () => {
			const { filled } = await api.admin.marketplace.fillLinks(s.id);
			toast.success(ms.linksDone(filled));
			void queryClient.invalidateQueries({ queryKey: ['products'] });
		});
	const reconnect = (s: MarketplaceShop) =>
		run(`connect ${s.id}`, async () => {
			const { url } = await api.admin.marketplace.connect({
				warehouse_id: s.warehouse_id,
				cash_account_id: s.cash_account_id
			});
			window.location.assign(url);
		});
	const disconnect = (s: MarketplaceShop) =>
		run(`leave ${s.id}`, async () => {
			put(await api.admin.marketplace.disconnect(s.id));
			leaveOpen = false;
			toast.success(ms.disconnected);
		});

	function open(shop?: MarketplaceShop) {
		editing = shop;
		dialogOpen = true;
	}
</script>

<SettingsCard id="sec-shops" icon={StoreIcon} title={ms.shops} help={ms.shopsHelp}>
	{#if shopsQ.error}
		<p class="text-sm text-destructive">{errorMessage(shopsQ.error)}</p>
	{:else if shopsQ.isPending}
		<Skeleton class="h-28 w-full" />
	{:else}
		{#if shops.length}
			<ul class="space-y-3">
				{#each shops as s (s.id)}{@render row(s)}{/each}
			</ul>
		{:else}
			<p class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
				{app.configured ? ms.none : ms.keysFirst}
			</p>
		{/if}
		{#if app.configured}
			<div class="mt-4 flex flex-wrap gap-2">
				<Button variant={shops.length ? 'outline' : 'default'} onclick={() => open()}>
					<PlusIcon aria-hidden="true" />{ms.connect}
				</Button>
				{#if app.mode === 'simulator'}
					<Button
						variant="outline"
						href={sellerCenter('simulator', PUBLIC_API_BASE_URL)}
						target="_blank"
						rel="noopener"
					>
						<ExternalLinkIcon aria-hidden="true" />{ms.openSimulator}
					</Button>
				{/if}
			</div>
		{/if}
	{/if}
</SettingsCard>

{#snippet row(s: MarketplaceShop)}
	<li class="rounded-lg border p-4">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="min-w-0">
				<h3 class="flex flex-wrap items-center gap-2 font-medium">
					{s.name}
					<Badge variant={shopBadge[s.status]}>{ms.status[s.status]}</Badge>
					{#if s.mode !== 'production'}<Badge variant="outline">{ms.modes[s.mode]}</Badge>{/if}
				</h3>
				<p class="mt-0.5 text-sm text-muted-foreground" aria-live="polite">
					{s.status === 'connected' && s.syncing
						? ms.syncing
						: s.synced_at
							? ms.syncedAt(formatDateTime(s.synced_at, locale.current))
							: ms.neverSynced}
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				{#if s.status === 'connected'}
					<Button
						variant="outline"
						size="sm"
						disabled={s.syncing || !!busy}
						onclick={() => sync(s)}
					>
						<RefreshCwIcon
							class={cn(s.syncing && 'animate-spin motion-reduce:animate-none')}
							aria-hidden="true"
						/>{ms.sync}
					</Button>
				{:else if app.configured && s.mode === app.mode}
					<Button size="sm" disabled={!!busy} onclick={() => reconnect(s)}>{ms.reconnect}</Button>
				{/if}
				{#if s.status !== 'disconnected'}
					<Button variant="outline" size="sm" onclick={() => open(s)}>{ms.edit}</Button>
					<Button
						variant="ghost"
						size="sm"
						class="text-destructive hover:text-destructive"
						disabled={!!busy}
						onclick={() => {
							leaving = s;
							leaveOpen = true;
						}}
					>
						{ms.disconnect}
					</Button>
				{/if}
			</div>
		</div>

		{#if s.status === 'expired'}
			{@render problem(ms.expiredHelp)}
		{:else if s.status === 'connected' && s.last_error}
			{@render problem(s.last_error)}
		{/if}
		{#if s.status === 'connected' && s.wallet_error && s.wallet_error !== s.last_error}
			{@render problem(ms.walletFailed(s.wallet_error))}
		{/if}
		{#if s.status === 'connected' && s.failing}
			{@render problem(`${ms.failingN(s.failing)}: ${s.failing_error}`)}
		{/if}

		<dl class="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
			<div>
				<dt class="text-xs text-muted-foreground">{ms.warehouse}</dt>
				<dd>{s.warehouse}</dd>
			</div>
			<div>
				<dt class="text-xs text-muted-foreground">{ms.account}</dt>
				<dd>
					{#if canOpen('/cash-accounts')}
						<a href="/cash-accounts/{s.cash_account_id}" class="hover:underline">
							{s.cash_account}
						</a>
					{:else}{s.cash_account}{/if}
					{#if s.bank_account}<span class="text-muted-foreground">→ {s.bank_account}</span>{/if}
				</dd>
			</div>
			<div>
				<dt class="text-xs text-muted-foreground">{ms.products}</dt>
				<dd>
					{ms.productsN(s.listings)},
					{#if s.unmapped && canOpen('/marketplace/orders')}
						<a
							href="/marketplace/orders?tab=products&mapped=false&shop={s.id}"
							class="font-medium text-warning-text hover:underline"
						>
							{ms.unmappedN(s.unmapped)}
						</a>
					{:else if s.unmapped}
						<span class="text-warning-text">{ms.unmappedN(s.unmapped)}</span>
					{:else}{ms.allMapped}{/if}
				</dd>
			</div>
		</dl>

		{#if s.status === 'connected' && s.mode === 'production' && s.listings && may('product.manage')}
			<div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3">
				<Button variant="outline" size="sm" disabled={!!busy} onclick={() => links(s)}>
					{ms.links}
				</Button>
				<p class="min-w-0 flex-1 basis-60 text-xs text-muted-foreground">{ms.linksHelp}</p>
			</div>
		{/if}
	</li>
{/snippet}

{#snippet problem(text: string)}
	<p
		class="mt-3 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2 text-sm wrap-anywhere text-warning-text"
	>
		<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{text}
	</p>
{/snippet}

<ShopDialog bind:open={dialogOpen} shop={editing} onsaved={put} />

<AlertDialog.Root bind:open={leaveOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{ms.disconnectTitle(leaving?.name ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{ms.disconnectBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={!!busy}
				onclick={(e: Event) => {
					e.preventDefault();
					if (leaving) void disconnect(leaving);
				}}
			>
				{ms.disconnect}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
