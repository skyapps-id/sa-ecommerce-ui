<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import {
		promotionReward,
		promotionTerms,
		type Promotion,
		type PromotionKind,
		type PromotionState
	} from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { KINDS, stateBadge, STATES } from '#lib/promotions.js';
	import { formatQty } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { page as appPage } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.promotions);
	const LIMIT = 20;
	const url = appPage.url.searchParams;
	const picked = <T extends string>(key: string, all: T[]) =>
		all.filter((x) => (url.get(key) ?? '').split(',').includes(x));

	// The filter lives in the URL so a reload or the back button keeps it.
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	let states = $state<PromotionState[]>(picked('state', STATES));
	let kinds = $state<PromotionKind[]>(picked('kind', KINDS));
	let page = $state(1);

	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const q = new URLSearchParams();
		if (search) q.set('q', search);
		if (states.length) q.set('state', states.join(','));
		if (kinds.length) q.set('kind', kinds.join(','));
		try {
			replaceState(q.size ? `?${q}` : appPage.url.pathname, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const listQ = createQuery(() => ({
		queryKey: ['promotions', 'list', { search, states, kinds, page }],
		queryFn: () =>
			api.admin.promotions.list({
				q: search || undefined,
				state: states.length ? states : undefined,
				kind: kinds.length ? kinds : undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const filtered = $derived(!!search || states.length > 0 || kinds.length > 0);

	const count = (n: number) => formatQty(n, locale.current);
	const terms = (p: Promotion) =>
		[promotionReward(p, locale.current), ...promotionTerms(p, locale.current)].join(' · ');
</script>

<PageHeader title={mp.title} description={mp.description}>
	{#snippet actions()}
		{#if may('promotion.manage')}
			<Button href="/promotions/new">
				<PlusIcon aria-hidden="true" />
				{mp.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if listQ.isSuccess && rows.length === 0 && !filtered && page === 1}
	<div
		class="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-14 text-center"
	>
		<span class="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
			<TicketPercentIcon class="size-6" aria-hidden="true" />
		</span>
		<h2 class="mt-4 font-semibold">{mp.none}</h2>
		<p class="mt-1 max-w-md text-muted-foreground">{mp.noneText}</p>
		{#if may('promotion.manage')}
			<Button class="mt-5" href="/promotions/new">
				<PlusIcon aria-hidden="true" />
				{mp.add}
			</Button>
		{/if}
	</div>
{:else}
	<div class="grid grid-cols-2 gap-3 sm:flex sm:items-center">
		<div class="relative col-span-2 w-full sm:max-w-xs">
			<label for="promo-search" class="sr-only">{mp.search}</label>
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				id="promo-search"
				type="search"
				bind:value={searchInput}
				placeholder={mp.search}
				class="pl-8"
			/>
		</div>
		<MultiSelect
			bind:value={states}
			options={STATES.map((s) => ({ value: s, label: mp.states[s] }))}
			label={m.common.status}
			allLabel={mp.allStates}
			onchange={() => (page = 1)}
			class="w-full sm:w-44"
		/>
		<MultiSelect
			bind:value={kinds}
			options={KINDS.map((k) => ({ value: k, label: mp.kinds[k] }))}
			label={mp.kind}
			allLabel={mp.allKinds}
			onchange={() => (page = 1)}
			class="w-full sm:w-44"
		/>
	</div>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{mp.promotion}</Table.Head>
					<Table.Head class="hidden md:table-cell">{mp.kind}</Table.Head>
					<Table.Head class="hidden xl:table-cell">{mp.schedule}</Table.Head>
					<Table.Head class="hidden text-right lg:table-cell">{mp.used}</Table.Head>
					<Table.Head class="hidden text-right lg:table-cell">{mp.given}</Table.Head>
					<Table.Head>{m.common.status}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if rows.length === 0}
					<TableState
						cols={6}
						pending={listQ.isPending}
						error={listQ.error}
						empty={filtered ? mp.noMatch : mp.none}
					/>
				{:else}
					{#each rows as p (p.id)}
						<Table.Row class="relative">
							<Table.Cell class="w-full max-w-0 min-w-40">
								<a
									href="/promotions/{p.id}"
									class="block truncate font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
								>
									{p.name}
								</a>
								<p class="truncate text-xs text-muted-foreground">{terms(p)}</p>
							</Table.Cell>
							<Table.Cell class="hidden md:table-cell">
								{#if p.kind === 'auto'}
									{mp.kinds.auto}
								{:else if p.code}
									<span class="font-mono font-medium">{p.code}</span>
									{#if p.voucher_count > 1}
										<p class="text-xs text-muted-foreground">
											{mp.moreCodes(count(p.voucher_count - 1))}
										</p>
									{/if}
								{:else}
									<span class="text-muted-foreground">{mp.noCode}</span>
								{/if}
							</Table.Cell>
							<Table.Cell class="hidden text-muted-foreground xl:table-cell">
								<p>{formatDateTime(p.starts_at, locale.current)}</p>
								<p class="text-xs">
									{p.ends_at
										? mp.until(formatDateTime(p.ends_at, locale.current))
										: mp.untilStopped}
								</p>
							</Table.Cell>
							<Table.Cell class="hidden text-right tabular-nums lg:table-cell">
								{p.usage_limit ? mp.usedOf(count(p.used), count(p.usage_limit)) : count(p.used)}
							</Table.Cell>
							<Table.Cell class="hidden text-right tabular-nums lg:table-cell">
								{formatRupiah(p.discount_total)}
							</Table.Cell>
							<Table.Cell>
								<Badge variant={stateBadge[p.state]}>{mp.states[p.state]}</Badge>
							</Table.Cell>
						</Table.Row>
					{/each}
				{/if}
			</Table.Body>
		</Table.Root>
	</div>

	<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />
{/if}
