<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import type { OrderStatus, ReportColumn, ReportGroup, SalesChannel } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { tableSheet, TooManyRowsError } from '#lib/export.js';
	import { statusVariant } from '#lib/orders.js';
	import { reportBranch, reportChannel, reportPeriod } from '#lib/report-period.svelte.js';
	import {
		AS_OF,
		CHANNELED,
		GROUPED,
		isNumeric,
		REPORT_GROUPINGS,
		reportCell,
		saleHref,
		SNAPSHOTS,
		validPeriod
	} from '#lib/reports.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());
	const mr = $derived(m.reports);
	const code = $derived(data.code);
	const snapshot = $derived(SNAPSHOTS.includes(code));
	const asOf = $derived(AS_OF.includes(code));
	const channeled = $derived(CHANNELED.includes(code));
	const channel = $derived<SalesChannel>(channeled ? reportChannel.value : '');
	const asked = $derived(channel ? { channel } : {});

	let groups = $state<Partial<Record<string, ReportGroup>>>({});
	const group = $derived(groups[code] ?? GROUPED[code] ?? 'day');
	let day = $state(todayJakarta());
	const range = $derived(
		asOf ? { from: day, to: day } : { from: reportPeriod.from, to: reportPeriod.to }
	);
	// Another report or period starts at its first page.
	const scope = $derived(
		`${code} ${range.from} ${range.to} ${group} ${reportBranch.id} ${channel}`
	);
	let at = $state({ scope: '', page: 1 });
	const page = $derived(at.scope === scope ? at.page : 1);

	const q = createQuery(() => ({
		queryKey: [
			'reports',
			'table',
			code,
			snapshot ? null : range,
			group,
			reportBranch.id,
			channel,
			page
		],
		queryFn: () => reportBranch.api.admin.reports.table(code, { ...range, group, ...asked, page }),
		enabled: snapshot || validPeriod(range),
		// Keep showing the old rows while loading, but never another report's.
		placeholderData: (prev: Awaited<ReturnType<typeof api.admin.reports.table>> | undefined) =>
			prev?.code === code ? keepPreviousData(prev) : undefined
	}));
	const r = $derived(q.data);
	const columns = $derived(r?.columns ?? []);
	const rows = $derived(r?.rows ?? []);
	const totals = $derived(columns.filter((c) => r?.totals[c.key] !== undefined));
	const label = (key: string) => mr.columns[key] ?? key;
	const text = (c: ReportColumn, v: string | undefined) =>
		reportCell(c.type, v, m, locale.current, c.key === 'month' ? 'month' : (r?.group ?? 'day'));
	async function download() {
		const all = await reportBranch.api.admin.reports.table(code, {
			...range,
			group,
			...asked,
			all: true
		});
		if (all.pagination.has_more) throw new TooManyRowsError();
		return tableSheet(all, m, locale.current);
	}
	const negative = (c: ReportColumn, v: string | undefined) => isNumeric(c) && !!v?.startsWith('-');
</script>

{#snippet value(c: ReportColumn, v: string | undefined, row: Record<string, string> = {})}
	{#if c.type === 'order' && v}
		<a href={saleHref(v, row.channel)} class="font-mono font-medium text-primary hover:underline">
			{v}
		</a>
	{:else if c.type === 'status' && v}
		<Badge variant={statusVariant(v as OrderStatus)}>{text(c, v)}</Badge>
	{:else if c.type === 'payout' && v}
		<Badge variant={v === 'waiting' ? 'warning' : 'success'}>{text(c, v)}</Badge>
	{:else}
		<span class={cn(negative(c, v) && 'text-destructive')}>{text(c, v)}</span>
	{/if}
{/snippet}

{#snippet branch()}
	{#if r?.branched !== false}
		<BranchFilter filter={reportBranch} labelled class="max-sm:w-full sm:w-52" />
	{/if}
{/snippet}

{#snippet file()}
	<DownloadMenu
		title={mr.tables[code].title}
		dates={snapshot ? [todayJakarta()] : [range.from, range.to]}
		table={download}
		scope={r?.branched ? undefined : ''}
		disabled={rows.length === 0 || q.isPlaceholderData}
	/>
{/snippet}

{#if snapshot}
	<p class="text-sm text-muted-foreground">{mr.snapshot}</p>
	<div class="flex flex-wrap items-end gap-3">
		{@render branch()}
		{@render file()}
	</div>
{:else if asOf}
	<div class="flex flex-wrap items-end gap-3">
		<div class="space-y-1.5 max-sm:flex-1 sm:w-48">
			<Label for="report-day">{m.accounting.sheet.asOf}</Label>
			<Input id="report-day" type="date" max={todayJakarta()} bind:value={day} />
		</div>
		{#if day !== todayJakarta()}
			<Button variant="outline" onclick={() => (day = todayJakarta())}>
				{m.accounting.sheet.today}
			</Button>
		{/if}
		{@render branch()}
		{@render file()}
	</div>
{:else}
	<PeriodFilter>
		{#if GROUPED[code]}
			<div class="space-y-1.5 max-sm:w-full sm:w-40">
				<Label for="report-group">{mr.groupBy}</Label>
				<select
					id="report-group"
					bind:value={() => group, (g) => (groups[code] = g)}
					class="{nativeSelect} w-full"
				>
					{#each REPORT_GROUPINGS as g (g)}<option value={g}>{mr.groupings[g]}</option>{/each}
				</select>
			</div>
		{/if}
		{#if channeled}
			<div class="space-y-1.5 max-sm:w-full sm:w-44">
				<Label for="report-channel">{mr.channel}</Label>
				<select id="report-channel" bind:value={reportChannel.value} class="{nativeSelect} w-full">
					<option value="">{mr.allChannels}</option>
					<option value="online">{mr.channels.online}</option>
					<option value="store">{mr.channels.store}</option>
					<option value="shopee">{mr.channels.shopee}</option>
				</select>
			</div>
		{/if}
		{@render branch()}
		{@render file()}
	</PeriodFilter>
{/if}

<div
	class={cn('space-y-4 transition-opacity', q.isPlaceholderData && 'opacity-50')}
	aria-busy={q.isFetching}
>
	<!-- Wide screens: the table. -->
	<div class="hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block">
		<Table.Root>
			{#if columns.length > 0}
				<Table.Header>
					<Table.Row>
						{#each columns as c (c.key)}
							<Table.Head class={cn(isNumeric(c) && 'text-right')}>{label(c.key)}</Table.Head>
						{/each}
					</Table.Row>
				</Table.Header>
			{/if}
			<Table.Body>
				{#if rows.length === 0}
					<TableState
						cols={Math.max(columns.length, 1)}
						pending={q.isPending}
						error={q.error}
						empty={code === 'loyalty-tiers'
							? mr.noPoints
							: snapshot || asOf
								? m.reports.stock.empty
								: mr.noData}
					/>
				{/if}
				{#each rows as row, i (i)}
					<Table.Row>
						{#each columns as c, n (c.key)}
							<Table.Cell
								class={cn(
									isNumeric(c) ? 'text-right tabular-nums' : 'max-w-72 whitespace-normal',
									(['date', 'order'].includes(c.type) ||
										['number', 'sale_no', 'purchase_no'].includes(c.key)) &&
										'whitespace-nowrap',
									c.type === 'datetime' && 'min-w-28',
									n === 0 && 'font-medium'
								)}
							>
								{@render value(c, row[c.key], row)}
							</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
			</Table.Body>
			{#if rows.length > 0 && totals.length > 0}
				<Table.Footer>
					<Table.Row>
						{#each columns as c, n (c.key)}
							<Table.Cell class={cn('font-semibold', isNumeric(c) && 'text-right tabular-nums')}>
								{#if n === 0}{mr.total}{:else if r?.totals[c.key] !== undefined}
									{@render value(c, r.totals[c.key])}
								{/if}
							</Table.Cell>
						{/each}
					</Table.Row>
				</Table.Footer>
			{/if}
		</Table.Root>
	</div>

	<!-- Phones: one block per row, so nothing scrolls sideways. -->
	<div class="space-y-3 md:hidden">
		{#if q.isPending}
			<Skeleton class="h-40 w-full" />
		{:else if q.isError}
			<p class="text-destructive">{errorMessage(q.error)}</p>
		{:else if rows.length === 0}
			<p class="rounded-xl border bg-card p-4 text-center text-muted-foreground shadow-xs">
				{code === 'loyalty-tiers'
					? mr.noPoints
					: snapshot || asOf
						? m.reports.stock.empty
						: mr.noData}
			</p>
		{:else}
			{#if totals.length > 0}
				<dl class="space-y-1.5 rounded-xl border bg-muted/40 p-4 text-sm">
					<p class="font-semibold">{mr.total}</p>
					{#each totals as c (c.key)}
						<div class="flex justify-between gap-4">
							<dt class="text-muted-foreground">{label(c.key)}</dt>
							<dd class="font-medium tabular-nums">{@render value(c, r?.totals[c.key])}</dd>
						</div>
					{/each}
				</dl>
			{/if}
			<ul class="divide-y rounded-xl border bg-card shadow-xs">
				{#each rows as row, i (i)}
					<li class="p-4 text-sm">
						<div class="font-medium">{@render value(columns[0], row[columns[0].key], row)}</div>
						<dl class="mt-2 space-y-1">
							{#each columns.slice(1) as c (c.key)}
								{#if row[c.key]}
									<div class="flex justify-between gap-4">
										<dt class="shrink-0 text-muted-foreground">{label(c.key)}</dt>
										<dd
											class={cn(
												'min-w-0 text-right wrap-break-word',
												isNumeric(c) && 'tabular-nums'
											)}
										>
											{@render value(c, row[c.key], row)}
										</dd>
									</div>
								{/if}
							{/each}
						</dl>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	<Pager
		bind:page={() => page, (p) => (at = { scope, page: p })}
		hasMore={r?.pagination.has_more ?? false}
	/>
</div>
