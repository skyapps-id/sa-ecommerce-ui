<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { formatRupiah } from '@sa-ecommerce/api';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import type { BranchFilter } from '#lib/branch-filter.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { forCompany, may } from '#lib/session.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	let { branch }: { branch: BranchFilter } = $props();
	const m = $derived(t());
	const md = $derived(m.finance.dash);

	const cash = $derived(may('cash.view'));
	/** Money still at the gateway is the company's, not a branch's. */
	const gateway = $derived(cash && forCompany() && !branch.id);
	const purchases = $derived(may('purchase.view'));

	const accountsQ = createQuery(() => ({
		enabled: cash,
		queryKey: ['cash', 'accounts', { branch: branch.id }],
		queryFn: () => branch.api.admin.cash.list()
	}));
	const outstandingQ = createQuery(() => ({
		enabled: gateway,
		queryKey: ['finance', 'outstanding'],
		queryFn: () => api.admin.finance.payouts.outstanding()
	}));
	const payablesQ = createQuery(() => ({
		enabled: purchases,
		queryKey: ['purchasing', 'payables', { branch: branch.id }],
		queryFn: () => branch.api.admin.purchasing.payables()
	}));

	const credit = $derived(may('receivable.view'));
	const receivablesQ = createQuery(() => ({
		enabled: credit,
		queryKey: ['receivables', 'list', { branch: branch.id }],
		queryFn: () => branch.api.admin.receivables.list()
	}));

	const sum = (values: string[]) => String(values.reduce((s, v) => s + Number(v), 0));
	const aged = $derived((outstandingQ.data ?? []).reduce((n, c) => n + c.aged_count, 0));
	const cards = $derived(
		[
			{
				label: md.balance,
				shown: cash,
				loading: accountsQ.isPending,
				value: accountsQ.data ? sum(accountsQ.data.map((a) => a.balance)) : null,
				warning: '',
				href: `/cash-accounts${branch.query}`,
				link: m.nav.cashAccounts
			},
			{
				label: md.uncleared,
				shown: gateway,
				loading: outstandingQ.isPending,
				value: outstandingQ.data ? sum(outstandingQ.data.map((c) => c.amount)) : null,
				warning: aged > 0 ? md.aged(aged) : '',
				href: '/payouts',
				link: m.nav.payouts
			},
			{
				label: md.receivables,
				shown: credit,
				loading: receivablesQ.isPending,
				value: receivablesQ.data?.debt ?? null,
				warning:
					Number(receivablesQ.data?.overdue ?? 0) > 0
						? md.overdue(formatRupiah(receivablesQ.data?.overdue ?? '0'))
						: '',
				href: `/receivables${branch.query}`,
				link: m.nav.receivables
			},
			{
				label: md.payables,
				shown: purchases,
				loading: payablesQ.isPending,
				value: payablesQ.data?.debt ?? null,
				warning:
					Number(payablesQ.data?.overdue ?? 0) > 0
						? md.overdue(formatRupiah(payablesQ.data?.overdue ?? '0'))
						: '',
				href: `/payables${branch.query}`,
				link: m.nav.payables
			}
		].filter((c) => c.shown)
	);
</script>

{#if cards.length}
	<Card.Root class="gap-3">
		<Card.Header><Card.Title>{md.title}</Card.Title></Card.Header>
		<Card.Content>
			<dl
				class={cn(
					'grid max-sm:divide-y sm:gap-4 sm:divide-x',
					{ 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 xl:grid-cols-4' }[
						cards.length
					]
				)}
			>
				{#each cards as c (c.href)}
					<div class="max-sm:not-first:pt-3 max-sm:not-last:pb-3 sm:not-first:pl-4">
						<dt class="text-sm text-muted-foreground">{c.label}</dt>
						<dd class="mt-1">
							{#if c.loading}
								<Skeleton class="h-7 w-32" />
							{:else}
								<span class="text-xl font-bold tracking-tight tabular-nums">
									{c.value === null ? '-' : formatRupiah(c.value)}
								</span>
							{/if}
							{#if c.warning}<p class="mt-1 text-xs text-warning-text">{c.warning}</p>{/if}
							<a
								href={c.href}
								class="mt-1 flex w-fit items-center gap-1 text-xs font-medium text-primary hover:underline"
							>
								{c.link}<ArrowRightIcon class="size-3" aria-hidden="true" />
							</a>
						</dd>
					</div>
				{/each}
			</dl>
		</Card.Content>
	</Card.Root>
{/if}
