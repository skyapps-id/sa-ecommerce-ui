<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import * as Card from '@sa-ecommerce/ui/components/ui/card/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import CustomerOrders from '#lib/components/customers/CustomerOrders.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatDate, formatQty } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mc = $derived(m.customers);
	const id = $derived(page.params.id ?? '');

	const customerQ = createQuery(() => ({
		queryKey: ['customers', 'detail', id],
		queryFn: () => api.admin.customers.get(id)
	}));
	const c = $derived(customerQ.data);
	const points = (n: number) => formatQty(String(n), locale.current);
</script>

<Button href="/customers" variant="ghost" size="sm" class="-ml-2 w-fit">
	<ArrowLeftIcon aria-hidden="true" />
	{mc.title}
</Button>

{#if customerQ.isPending}
	<Skeleton class="h-8 w-64" />
	<Skeleton class="h-96 w-full" />
{:else if customerQ.isError}
	<div class="rounded-lg border py-10 text-center">
		<p class="text-destructive">{errorMessage(customerQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/customers">{mc.backToList}</Button>
	</div>
{:else if c}
	<PageHeader
		title={c.name}
		description={mc.joinedOn(formatDateTime(c.created_at, locale.current))}
	/>

	<div class="grid gap-4 sm:grid-cols-2 {c.loyalty.enabled ? 'xl:grid-cols-3' : ''}">
		<ReportStat label={mc.totalSpent} value={formatRupiah(c.total_spent)}>
			{mc.spentNote}
		</ReportStat>
		<ReportStat label={mc.orderCount} value={points(c.order_count)}>
			{c.last_order_at
				? mc.lastOrderOn(formatDateTime(c.last_order_at, locale.current))
				: mc.noOrders}
		</ReportStat>
		{#if c.loyalty.enabled}
			<div class="max-xl:sm:col-span-2">
				<ReportStat label={mc.pointsOf(c.loyalty.year)} value={points(c.loyalty.points)}>
					<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
						{#if c.loyalty.tier}<Badge variant="secondary">{c.loyalty.tier.name}</Badge>{/if}
						<span>
							{c.loyalty.next_tier
								? mc.toNext(
										points(c.loyalty.next_tier.min_points - c.loyalty.points),
										c.loyalty.next_tier.name
									)
								: mc.topTier}
							· {mc.resets(formatDate(c.loyalty.resets_on, locale.current))}
						</span>
					</span>
				</ReportStat>
			</div>
		{/if}
	</div>

	<div class="grid gap-4 lg:grid-cols-3">
		<div class="lg:col-span-2">
			{#if may('order.view')}
				{#key id}<CustomerOrders customerId={id} />{/key}
			{/if}
		</div>
		<div class="space-y-4">
			<Card.Root>
				<Card.Header><Card.Title>{mc.contactTitle}</Card.Title></Card.Header>
				<Card.Content>
					<dl class="space-y-2 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{mc.email}</dt>
							<dd class="min-w-0 text-right">
								<a href="mailto:{c.email}" class="break-all hover:underline">{c.email}</a>
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{mc.phone}</dt>
							<dd>
								{#if c.phone}<a href="tel:{c.phone}" class="hover:underline">
										{c.phone}
									</a>{:else}-{/if}
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{mc.lastLogin}</dt>
							<dd class="text-right">
								{formatDateTime(c.last_login_at ?? undefined, locale.current)}
							</dd>
						</div>
					</dl>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header><Card.Title>{mc.addressesTitle}</Card.Title></Card.Header>
				<Card.Content class="text-sm">
					{#if c.addresses.length === 0}
						<p class="text-muted-foreground">{mc.noAddresses}</p>
					{:else}
						<ul class="divide-y">
							{#each c.addresses as a (a.id)}
								<li class="py-3 first:pt-0 last:pb-0">
									<p class="flex flex-wrap items-center gap-2 font-medium">
										{a.label}
										{#if a.is_default}<Badge variant="muted">{mc.mainAddress}</Badge>{/if}
									</p>
									<p class="mt-1">
										{a.recipient_name} <span class="text-muted-foreground">· {a.phone}</span>
									</p>
									<p class="wrap-break-word text-muted-foreground">
										{[a.address_line, a.village, a.district, a.city, a.province]
											.filter(Boolean)
											.join(', ')}
										{a.postal_code}
									</p>
								</li>
							{/each}
						</ul>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>
	</div>
{/if}
