<script lang="ts">
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type {
		MarketplaceWalletAccount,
		MarketplaceWalletEntry,
		MarketplaceWalletKind
	} from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import NoShop from '#lib/components/marketplace/NoShop.svelte';
	import WalletDialog from '#lib/components/marketplace/WalletDialog.svelte';
	import { codeMessage } from '@sa-ecommerce/api';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { nativeSelect } from '#lib/stock.js';
	import { WALLET_KINDS, walletBadge, walletDifference, walletWhy } from '#lib/marketplace.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mw = $derived(m.marketplace.wallet);
	const queryClient = useQueryClient();
	const COLS = 4;

	let onlyOpen = $state(false);
	let kind = $state<MarketplaceWalletKind | ''>('');
	let page = $state(1);

	const walletQ = createQuery(() => ({
		queryKey: ['marketplace', 'wallet', { onlyOpen, kind, page }],
		queryFn: () =>
			api.admin.marketplace.wallet({
				state: onlyOpen ? 'open' : undefined,
				kind: kind || undefined,
				page,
				limit: 20
			}),
		refetchInterval: 30_000,
		placeholderData: keepPreviousData
	}));
	const accounts = $derived(walletQ.data?.accounts ?? []);
	const rows = $derived(walletQ.data?.items ?? []);
	const waiting = $derived(walletQ.data?.open ?? 0);
	const shops = $derived(accounts.flatMap((a) => a.shops));
	const empty = $derived(onlyOpen && !kind ? mw.allDone : onlyOpen || kind ? mw.noMatch : mw.empty);
	const TABS = $derived([
		{ value: false, label: mw.all },
		{ value: true, label: waiting ? `${mw.open} (${waiting})` : mw.open }
	]);

	let bookOpen = $state(false);
	let booking = $state.raw<MarketplaceWalletEntry | undefined>();
	// Both sides of a transfer differ; the shop's own account is the one that has it.
	const ownAccount = $derived(
		accounts.find((a) => booking && a.shops.includes(booking.shop))?.cash_account_id
	);
	function changed() {
		for (const key of ['marketplace', 'finance', 'cash', 'reports']) {
			void queryClient.invalidateQueries({ queryKey: [key] });
		}
	}
	const why = (e: MarketplaceWalletEntry) =>
		walletWhy(e, m, (code) => codeMessage(code, locale.current));
</script>

<PageHeader title={mw.title} description={mw.description} />

{#if walletQ.data && !accounts.length && !rows.length && !onlyOpen && !kind}
	<NoShop />
{:else}
	{#if walletQ.isPending}
		<Skeleton class="h-28 w-full rounded-xl" />
	{/if}
	{#each accounts as a (a.cash_account_id)}{@render account(a)}{/each}

	<div class="flex flex-wrap items-center gap-3">
		<div
			role="group"
			aria-label={mw.booking}
			class="flex max-w-full overflow-x-auto rounded-md border p-0.5 max-sm:w-full"
		>
			{#each TABS as tab (tab.value)}
				<button
					type="button"
					aria-pressed={onlyOpen === tab.value}
					onclick={() => {
						onlyOpen = tab.value;
						page = 1;
					}}
					class={cn(
						'h-8 flex-1 rounded-sm px-3 text-sm whitespace-nowrap transition-colors',
						onlyOpen === tab.value
							? 'bg-primary text-primary-foreground'
							: 'text-muted-foreground hover:text-foreground'
					)}
				>
					{tab.label}
				</button>
			{/each}
		</div>
		<select
			aria-label={mw.kind}
			bind:value={kind}
			onchange={() => (page = 1)}
			class="{nativeSelect} max-sm:w-full sm:ml-auto sm:w-56"
		>
			<option value="">{mw.allKinds}</option>
			{#each WALLET_KINDS as k (k)}<option value={k}>{mw.kinds[k]}</option>{/each}
		</select>
	</div>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{mw.entry}</Table.Head>
					<Table.Head class="hidden md:table-cell">{mw.booking}</Table.Head>
					<Table.Head class="text-right">{mw.amount}</Table.Head>
					<Table.Head class="hidden w-0 sm:table-cell">
						<span class="sr-only">{m.common.actions}</span>
					</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each rows as e (e.id)}{@render row(e)}{:else}
					<TableState cols={COLS} pending={walletQ.isPending} error={walletQ.error} {empty} />
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
	<Pager bind:page hasMore={walletQ.data?.has_more ?? false} />
{/if}

{#snippet account(a: MarketplaceWalletAccount)}
	{const gap = $derived(walletDifference(a))}
	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={a.cash_account}>
		<div class="flex flex-wrap items-baseline justify-between gap-x-4">
			<h2 class="font-semibold">{a.shops.join(', ')}</h2>
			<p class="text-xs text-muted-foreground">
				{a.read_at ? mw.readAt(formatDateTime(a.read_at, locale.current)) : mw.unread}
			</p>
		</div>
		<dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
			<div>
				<dt class="text-xs text-muted-foreground">{mw.theirs}</dt>
				<dd class="text-lg font-semibold tabular-nums">
					{a.theirs === null ? '-' : formatRupiah(a.theirs)}
				</dd>
			</div>
			<div>
				<dt class="text-xs text-muted-foreground">{mw.ours}</dt>
				<dd class="text-lg font-semibold tabular-nums">{formatRupiah(a.balance)}</dd>
				<dd class="text-xs">
					<a
						href="/cash-accounts/{a.cash_account_id}"
						class="text-muted-foreground hover:text-foreground hover:underline"
					>
						{a.cash_account}
					</a>
				</dd>
			</div>
			{#if gap !== null}
				<div class="max-sm:col-span-full">
					<dt class="text-xs text-muted-foreground">{mw.difference}</dt>
					{#if gap === 0}
						<dd class="text-lg font-semibold text-success-text">{mw.same}</dd>
					{:else}
						<dd class="text-lg font-semibold text-warning-text tabular-nums">
							{formatRupiah(String(gap))}
						</dd>
						<dd class="text-xs text-muted-foreground">{mw.differenceHelp}</dd>
					{/if}
				</div>
			{/if}
		</dl>
		{#if a.error}
			<p
				class="mt-3 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2 text-sm wrap-anywhere text-warning-text"
			>
				<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{mw.failed(a.error)}
			</p>
		{/if}
	</section>
{/snippet}

{#snippet booked(e: MarketplaceWalletEntry)}
	{#if e.state === 'booked'}
		<a href="/cash-transactions?focus={e.cash_transaction_id}" class="hover:underline">
			{e.booked_as || mw.otherIncome}
		</a>
		<p class="font-mono text-xs text-muted-foreground">{e.cash_number}</p>
	{:else if e.state === 'matched'}
		<span class="text-muted-foreground">{e.kind === 'order' ? mw.inOrder : mw.undone}</span>
	{:else}
		<Badge variant={walletBadge[e.state]}>{mw.states[e.state]}</Badge>
		{#if e.state === 'open'}
			<p class="mt-0.5 text-xs text-muted-foreground">{why(e)}</p>
		{/if}
	{/if}
{/snippet}

{#snippet action(e: MarketplaceWalletEntry)}
	{#if may('cash.manage') && (e.state === 'open' || e.state === 'ignored')}
		<Button
			size="sm"
			variant={e.state === 'open' ? 'default' : 'outline'}
			aria-label="{mw.book} {mw.kinds[e.kind]} {formatRupiah(e.amount)}"
			onclick={() => {
				booking = e;
				bookOpen = true;
			}}
		>
			{mw.book}
		</Button>
	{/if}
{/snippet}

{#snippet row(e: MarketplaceWalletEntry)}
	<Table.Row>
		<Table.Cell class="align-top whitespace-normal">
			<p class="font-medium">
				{mw.kinds[e.kind]}
				{#if e.order_number}
					{#if e.order_id && canOpen('/marketplace/orders')}
						<a
							href="/marketplace/orders/{e.order_id}"
							class="font-mono text-xs font-normal hover:underline"
						>
							{e.order_number}
						</a>
					{:else}<span class="font-mono text-xs font-normal">{e.order_number}</span>{/if}
				{/if}
			</p>
			<p class="text-xs wrap-anywhere text-muted-foreground">
				{[
					formatDateTime(e.occurred_at, locale.current),
					shops.length > 1 ? e.shop : '',
					e.note || (e.kind === 'other' ? e.type : '')
				]
					.filter(Boolean)
					.join(' · ')}
			</p>
			<div class="mt-1.5 text-sm md:hidden">{@render booked(e)}</div>
		</Table.Cell>
		<Table.Cell class="hidden align-top whitespace-normal md:table-cell">
			{@render booked(e)}
		</Table.Cell>
		<Table.Cell class="text-right align-top font-medium whitespace-nowrap tabular-nums">
			{formatRupiah(e.amount)}
			<div class="mt-1.5 sm:hidden">{@render action(e)}</div>
		</Table.Cell>
		<Table.Cell class="hidden text-right align-top sm:table-cell">{@render action(e)}</Table.Cell>
	</Table.Row>
{/snippet}

<WalletDialog bind:open={bookOpen} entry={booking} accountId={ownAccount} ondone={changed} />
